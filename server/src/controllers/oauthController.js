import User from '../models/User.js';
import Profile from '../models/Profile.js';
import OAuthAccount from '../models/OAuthAccount.js';
import UserSession from '../models/UserSession.js';
import { env } from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  generateRandomToken,
  getCookieOptions,
  hashToken,
  setAuthCookies,
  signAccessToken,
  signRefreshToken,
} from '../utils/tokens.js';

const OAUTH_STATE_COOKIE = 'nf_oauth_state';

function getProviderConfig(provider) {
  const callbackUrl = `${env.SERVER_URL}/api/auth/oauth/${provider}/callback`;

  switch (provider) {
    case 'google':
      return {
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
        authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
        tokenUrl: 'https://oauth2.googleapis.com/token',
        scope: 'openid email profile',
        callbackUrl,
      };
    case 'github':
      return {
        clientId: env.GITHUB_CLIENT_ID,
        clientSecret: env.GITHUB_CLIENT_SECRET,
        authUrl: 'https://github.com/login/oauth/authorize',
        tokenUrl: 'https://github.com/login/oauth/access_token',
        scope: 'read:user user:email',
        callbackUrl,
      };
    case 'microsoft':
      return {
        clientId: env.MICROSOFT_CLIENT_ID,
        clientSecret: env.MICROSOFT_CLIENT_SECRET,
        authUrl: `https://login.microsoftonline.com/${env.MICROSOFT_TENANT_ID}/oauth2/v2.0/authorize`,
        tokenUrl: `https://login.microsoftonline.com/${env.MICROSOFT_TENANT_ID}/oauth2/v2.0/token`,
        scope: 'openid profile email User.Read',
        callbackUrl,
      };
    default:
      return null;
  }
}

export const oauthStart = (req, res) => {
  const provider = req.params.provider?.toLowerCase();
  const config = getProviderConfig(provider);

  if (!config) {
    return res.redirect(`${env.CLIENT_URL}/login?error=unsupported_provider`);
  }

  if (!config.clientId || !config.clientSecret) {
    return res.redirect(
      `${env.CLIENT_URL}/login?error=${encodeURIComponent(
        `${provider} OAuth is not configured yet. Add credentials to server/.env.`
      )}`
    );
  }

  const state = generateRandomToken(24);
  res.cookie(
    OAUTH_STATE_COOKIE,
    state,
    getCookieOptions({ httpOnly: true, maxAge: 10 * 60 * 1000 })
  );

  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.callbackUrl,
    response_type: 'code',
    scope: config.scope,
    state,
  });

  if (provider === 'google') {
    params.set('access_type', 'offline');
    params.set('prompt', 'select_account');
  }

  return res.redirect(`${config.authUrl}?${params.toString()}`);
};

async function fetchOAuthProfile(provider, accessToken) {
  if (provider === 'google') {
    const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return {
      providerId: data.sub,
      email: data.email?.toLowerCase(),
      name: data.name || 'Google User',
      avatarUrl: data.picture || '',
      verified: Boolean(data.email_verified),
    };
  }

  if (provider === 'github') {
    const [userRes, emailsRes] = await Promise.all([
      fetch('https://api.github.com/user', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'User-Agent': 'NoteFlow-App',
        },
      }),
      fetch('https://api.github.com/user/emails', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'User-Agent': 'NoteFlow-App',
        },
      }),
    ]);

    if (!userRes.ok) return null;
    const userData = await userRes.json();
    const emails = emailsRes.ok ? await emailsRes.json() : [];
    const primaryEmail = Array.isArray(emails)
      ? emails.find((e) => e.primary && e.verified) || emails.find((e) => e.verified)
      : null;

    return {
      providerId: userData.id ? String(userData.id) : null,
      email: (primaryEmail?.email || userData.email || '').toLowerCase(),
      name: userData.name || userData.login || 'GitHub User',
      avatarUrl: userData.avatar_url || '',
      verified: Boolean(primaryEmail?.verified || userData.email),
    };
  }

  if (provider === 'microsoft') {
    const res = await fetch('https://graph.microsoft.com/v1.0/me', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const email = (data.mail || data.userPrincipalName || '').toLowerCase();

    return {
      providerId: data.id,
      email,
      name: data.displayName || 'Microsoft User',
      avatarUrl: '',
      verified: Boolean(email),
    };
  }

  return null;
}

export const oauthCallback = asyncHandler(async (req, res) => {
  const provider = req.params.provider?.toLowerCase();
  const { code, state, error } = req.query;
  const savedState = req.cookies?.[OAUTH_STATE_COOKIE];
  res.clearCookie(OAUTH_STATE_COOKIE, getCookieOptions({ httpOnly: true }));

  if (error || !code || !state || !savedState || state !== savedState) {
    return res.redirect(
      `${env.CLIENT_URL}/login?error=${encodeURIComponent(
        'OAuth authentication failed or was cancelled.'
      )}`
    );
  }

  const config = getProviderConfig(provider);
  if (!config || !config.clientId || !config.clientSecret) {
    return res.redirect(`${env.CLIENT_URL}/login?error=oauth_not_configured`);
  }

  const tokenBody = new URLSearchParams({
    client_id: config.clientId,
    client_secret: config.clientSecret,
    code: String(code),
    redirect_uri: config.callbackUrl,
    grant_type: 'authorization_code',
  });

  const tokenRes = await fetch(config.tokenUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: tokenBody.toString(),
  });

  const tokenData = await tokenRes.json();
  if (!tokenData.access_token) {
    return res.redirect(
      `${env.CLIENT_URL}/login?error=${encodeURIComponent('Failed to exchange OAuth token.')}`
    );
  }

  const profile = await fetchOAuthProfile(provider, tokenData.access_token);
  if (!profile?.email || !profile?.providerId) {
    return res.redirect(
      `${env.CLIENT_URL}/login?error=${encodeURIComponent(
        'Unable to retrieve a verified email from OAuth provider.'
      )}`
    );
  }

  let user = await User.findOne({
    $or: [
      { [`oauthProviders.${provider}.id`]: profile.providerId },
      { email: profile.email },
    ],
  });

  if (!user) {
    user = await User.create({
      name: profile.name,
      email: profile.email,
      avatarUrl: profile.avatarUrl,
      isEmailVerified: profile.verified,
      authProviders: [provider],
      oauthProviders: {
        [provider]: { id: profile.providerId },
      },
    });
  } else {
    user.oauthProviders = user.oauthProviders || {};
    user.oauthProviders[provider] = { id: profile.providerId };
    if (Array.isArray(user.authProviders) && !user.authProviders.includes(provider)) {
      user.authProviders.push(provider);
    }
    if (!user.avatarUrl && profile.avatarUrl) user.avatarUrl = profile.avatarUrl;
    if (profile.verified) user.isEmailVerified = true;
  }

  const accessToken = signAccessToken(user._id.toString());
  const refreshToken = signRefreshToken(user._id.toString(), true);
  const refreshHash = hashToken(refreshToken);
  user.refreshTokenHash = refreshHash;
  user.lastLoginAt = new Date();
  await user.save();

  await Promise.all([
    Profile.findOneAndUpdate(
      { userId: user._id },
      {
        $setOnInsert: {
          userId: user._id,
          displayName: user.name,
          avatar: user.avatarUrl,
          major: user.major,
        },
      },
      { upsert: true, new: true }
    ),
    OAuthAccount.findOneAndUpdate(
      { provider, providerUserId: profile.providerId },
      {
        $set: {
          userId: user._id,
          providerEmail: profile.email,
          profileSnapshot: { name: profile.name, avatarUrl: profile.avatarUrl },
          lastUsedAt: new Date(),
        },
        $setOnInsert: { connectedAt: new Date() },
      },
      { upsert: true, new: true }
    ),
    UserSession.create({
      userId: user._id,
      refreshTokenHash: refreshHash,
      rememberMe: true,
      userAgent: req.get('user-agent') || '',
      ipAddress: req.ip || '',
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    }),
  ]);

  setAuthCookies(res, { accessToken, refreshToken, rememberMe: true });

  return res.redirect(`${env.CLIENT_URL}/oauth/callback`);
});
