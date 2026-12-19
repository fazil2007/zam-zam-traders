const value = process.env.JWT_SECRET || "";
const secret = value.trim().length >= 32 && !/^(replace_with_|use_a_random_secret)/i.test(value)
  ? value : null;
module.exports = { secret };
