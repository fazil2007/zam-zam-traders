const router = require("express").Router();
const verifyAdmin = require("../middleware/authMiddleware");
const { validDate, salesReport } = require("../reporting");

router.get("/summary", verifyAdmin, async (req, res) => {
  const { from, to } = req.query;
  if (!validDate(from) || !validDate(to) || from > to) {
    return res.status(400).json({ message: "Choose a valid date range in YYYY-MM-DD format." });
  }
  res.json(await salesReport(from, to));
});

module.exports = router;
