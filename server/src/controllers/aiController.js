export const getAiStatusPlaceholder = (req, res) => {
  res.status(200).json({
    success: true,
    message: 'AI Assistance endpoint (protected)',
    userId: req.user._id.toString(),
    data: { ready: true },
  });
};
