export const getNotebooksPlaceholder = (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Notebooks endpoint (protected)',
    userId: req.user._id.toString(),
    data: [],
  });
};
