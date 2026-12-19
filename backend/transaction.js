const pool = require("./db");

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Pin every statement, including rollback, to the connection owning the locks.
// The caller sends the response only after a successful commit.
async function transaction(work) {
  const connection = await pool.promise().getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      connection.destroy();
    }
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = { transaction, RequestError };
