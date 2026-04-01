const db = require('../config/db'); 

const JournalModel = {
  // Create Trade (Table columns ke sath matched)
  create: async (data) => {
    const { 
      user_id, trade_date, symbol, strategy, type, rr, pnl, emotions 
    } = data;

    // Table columns: user_id, trade_date, symbol, strategy, type, rr, pnl, emotions
    const query = `INSERT INTO trades 
      (user_id, trade_date, symbol, strategy, type, rr, pnl, emotions) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;

    const [result] = await db.query(query, [
      user_id, trade_date, symbol, strategy, type, rr, pnl, emotions
    ]);
    
    return result;
  },
  
  // Find only current user's trades
  findByUser: async (userId) => {
    const [rows] = await db.query("SELECT * FROM trades WHERE user_id = ? ORDER BY trade_date DESC", [userId]);
    return rows;
  }
};

module.exports = JournalModel;