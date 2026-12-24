export const getPagesPlaceholder = (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Pages endpoint (protected)',
    userId: req.user._id.toString(),
    data: [],
  });
};
