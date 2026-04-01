import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './App.css';
import { LogOut, FileSpreadsheet } from 'lucide-react';
import * as XLSX from 'xlsx';
const TradingJournal = () => {
    const navigate = useNavigate();
    // States for data and form
    const [trades, setTrades] = useState([]);
    const [openMenuId, setOpenMenuId] = useState(null);
    const [selectedMonth, setSelectedMonth] = useState("all");
    const [selectedYear, setSelectedYear] = useState("all");
    const [selectedStrategy, setSelectedStrategy] = useState("all");
const [selectedEmotion, setSelectedEmotion] = useState("all");
    useEffect(() => {
        const closeMenu = () => setOpenMenuId(null);
        window.addEventListener('click', closeMenu);
        return () => window.removeEventListener('click', closeMenu);
    }, []);
    const [formData, setFormData] = useState({
        trade_date: '',
        symbol: '',
        strategy: '200 EMA',
        type: 'LONG',
        emotions: 'Neutral',
        rr: '',
        pnl: ''
    });
    const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ];
 // TradingJournal.js mein fetchTrades function ko aise update karein
const fetchTrades = async () => {
    const token = localStorage.getItem('token'); // Login ke waqt jo save kiya tha
    try {
        const res = await axios.get('http://localhost:5199/api/trades', {
            headers: { Authorization: `Bearer ${token}` }
        });
        setTrades(res.data);
    } catch (err) {
        console.error("Fetch error:", err);
    }
};
    useEffect(() => {
        fetchTrades();
    }, []);

    // 2. Handle Input Changes
    const handleChange = (e) => {
        const { id, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [id]: value
        }));
    };
    const deleteTrade = async (id) => {
        // Confirmation Dialog
        if (window.confirm("Are you sure you want to delete this trade?")) {
            try {
                // URL must match the backend: /api/trades/delete/${id}
                const res = await axios.delete(`http://localhost:5199/api/trades/delete/${id}`);

                if (res.status === 200) {
                    // UI Refresh
                    fetchTrades();
                    setOpenMenuId(null); // Dropdown band karein
                    console.log(res.data.message);
                }
            } catch (err) {
                console.error("Frontend Delete Error:", err);
                alert("Delete failed! Check if the ID exists.");
            }
        }
    };
    // 3. Form submit (Post to DB)
const addTrade = async (e) => {
    e.preventDefault();
    
    // 1. Token nikaalein (Jo login ke waqt save kiya tha)
    const token = localStorage.getItem('token');

    try {
        // 2. Axios POST request mein headers bhejein
        await axios.post('http://localhost:5199/api/trades', formData, {
            headers: {
                Authorization: `Bearer ${token}` // Ye sabse zaroori hai
            }
        });

        fetchTrades(); // Refresh table
           


        // jjj
        // 3. Reset form (Note: user_id ko blank rakh sakte hain kyunki backend req.user.id se lega)
        setFormData({ 
            trade_date: '', 
            symbol: '', 
            strategy: '200 EMA', 
            emotions: "Neutral", 
            type: 'LONG', 
            rr: '', 
            pnl: '',
            
        });
        alert("Trade Committed to Ledger!");
    } catch (err) {
        console.error("Submission error:", err);
        // Agar 403 error hai toh iska matlab login session expire ho gaya ho sakta hai
        if (err.response && err.response.status === 403) {
            alert("Session expired or Unauthorized. Please login again.");
        } else {
            alert("Failed to save trade.");
        }
    }
};

    const clearAll = () => {
        if (window.confirm("Are you sure you want to erase all history?")) {
            console.log("History Erased Logic goes here");
        }
    };
    // Sabhi trades se unique years ki list nikalna
    const availableYears = [...new Set(trades.map(trade =>
        new Date(trade.trade_date).getFullYear().toString()
    ))].sort((a, b) => b - a); // Latest year upar dikhane ke liye sort kiya

const filteredTrades = trades.filter((trade) => {
    const tradeDate = new Date(trade.trade_date);

    // Check karein ki date valid hai ya nahi
    if (isNaN(tradeDate)) return false;

    const tradeMonth = tradeDate.getMonth().toString();
    const tradeYear = tradeDate.getFullYear().toString();

    // 1. Month aur Year ka match check karein (Ye miss ho gaya tha)
    const monthMatch = selectedMonth === "all" || tradeMonth === selectedMonth;
    const yearMatch = selectedYear === "all" || tradeYear === selectedYear;
    
    // 2. Strategy aur Emotion ka match
    const strategyMatch = selectedStrategy === "all" || trade.strategy === selectedStrategy;
    const emotionMatch = selectedEmotion === "all" || trade.emotions === selectedEmotion;

    // Sabhi 4 conditions ka 'TRUE' hona zaroori hai
    return monthMatch && yearMatch && strategyMatch && emotionMatch;
});

    // 4. Calculations for UI Stats
    // Sirf wahi trades jo filter ke baad bachi hain
    const totalTrades = filteredTrades.length;
    const winTrades = filteredTrades.filter(t => parseFloat(t.pnl) > 0).length;
    const losses = filteredTrades.filter(t => parseFloat(t.pnl) < 0).length;
    const totalPnL = filteredTrades.reduce((acc, t) => acc + parseFloat(t.pnl || 0), 0);
    const winRate = totalTrades > 0
        ? ((winTrades / totalTrades) * 100).toFixed(1)
        : 0;
    // Apne Component ke andar, return se pehle ise likhein:
    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };
    const handleLogout = () => {
        if (window.confirm("Are you sure you want to logout?")) {
            localStorage.removeItem('token'); // Token delete karein
            navigate('/');
        }
    };
    const downloadCSV = () => {
        // 1. Check karein ki data hai ya nahi
        if (filteredTrades.length === 0) {
            alert("No trades found to export!");
            return;
        }

        try {
            // 2. Data ko CSV ke liye format karein
            const csvData = filteredTrades.map(trade => ({
                "Date": new Date(trade.trade_date).toLocaleDateString('en-GB'),
                "Symbol": trade.symbol,
                "Strategy": trade.strategy,
                "Type": trade.type,
                "Emotion": trade.emotions || 'Neutral',
                "R:R": trade.rr,
                "PnL ($)": parseFloat(trade.pnl).toFixed(2)
            }));

            // 3. XLSX library ka use karke worksheet banayein
            const worksheet = XLSX.utils.json_to_sheet(csvData);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Trades");

            // 4. .csv extension ke saath file write karein
            // bookType: 'csv' specify karna zaroori hai
            XLSX.writeFile(workbook, `Phoenix_Ledger_${new Date().toLocaleDateString()}.csv`, { bookType: 'csv' });

        } catch (error) {
            console.error("CSV Export Error:", error);
            alert("Failed to generate CSV file.");
        }
    };
    return (
        <main className="flex items-center justify-center h-screen p-6">
            <div className="journal-container w-full max-w-[1400px]">
                {/* --- SIDEBAR --- */}
                <aside className="sidebar p-8 flex flex-col">
                    <div className="mb-8 flex items-center gap-3">
                        <div className="w-12 h-12 bg-orange-600 rounded-full flex items-center justify-center font-bold overflow-hidden">
                            <img src="/111.png" alt="logo" className="w-full h-full object-cover" />
                        </div>
                        <h1 className="text-2xl font-bold tracking-tighter uppercase leading-tight">
                            Phoenix <span className="text-orange-600">Ledger</span>
                        </h1>
                    </div>

                    <form className="flex flex-col gap-5" onSubmit={addTrade}>
                        <div>
                            <label className="text-xs text-gray-500 font-bold uppercase ml-1" htmlFor="trade_date">
                                Trade Date (Optional)
                            </label>
                            <input
                                type="date"
                                id="trade_date"
                                value={formData.trade_date}
                                onChange={handleChange}
                                required
                            />
                        </div>
                        <div>
                            <label className="text-xs text-gray-500 font-bold uppercase ml-1" htmlFor="symbol">
                                Asset Name
                            </label>
                            <input
                                type="text"
                                id="symbol"
                                placeholder="BTC/USD"
                                value={formData.symbol}
                                onChange={handleChange}
                                required
                            />
                        </div>
                        <div>
                            <label className="text-xs text-gray-500 font-bold uppercase ml-1" htmlFor="strategy">
                                Strategy
                            </label>
                            <select id="strategy" value={formData.strategy} onChange={handleChange}>
                                <option value="200 EMA">200</option>
                                <option value="9/20 EMA (30 min.)">9</option>
                                <option value="1 Hour Rejection">1 </option>
                            </select>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs text-gray-500 font-bold uppercase ml-1" htmlFor="type">
                                    Bias
                                </label>
                                <select id="type" value={formData.type} onChange={handleChange}>
                                    <option value="LONG">LONG</option>
                                    <option value="SHORT">SHORT</option>
                                </select>
                            </div>
                            <div>
                                <label className="text-xs text-gray-500 font-bold uppercase ml-1" htmlFor="rr">
                                    R:R Ratio
                                </label>
                                <input
                                    type="text"
                                    id="rr"
                                    placeholder="1:2"
                                    value={formData.rr}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>
                        <div>
                            <label className="text-xs text-gray-500 font-bold uppercase ml-1" htmlFor="pnl">
                                Net PnL ($)
                            </label>
                            <input
                                type="number"
                                id="pnl"
                                placeholder="0.00"
                                step="0.01"
                                value={formData.pnl}
                                onChange={handleChange}
                                required
                            />
                        </div>
                        <div className="flex flex-col gap-2">
                            <label className="text-[10px] uppercase font-bold text-gray-500">Trading Emotion</label>
                            <select
                                name="emotions"
                                // Agar state khali ho toh default 'Neutral' pakdega
                                value={formData.emotions || "Neutral"}
                                onChange={handleInputChange}
                                className="bg-[#1a1a1a] border border-white/10 p-2 rounded text-white text-xs outline-none w-full"
                            >
                                <option value="Neutral">😐 Neutral</option>
                                <option value="Greedy">🤑 Greedy</option>
                                <option value="Fearful">😨 Fearful</option>
                                <option value="Disciplined">🎯 Disciplined</option>
                                <option value="Revenge">😡 Revenge Trading</option>
                                <option value="Anxious">😰 Anxious</option>
                            </select>
                        </div>
                        <button type="submit" className="btn-log mt-2">
                            Commit Trade
                        </button>

                        <button
                            type="button"
                            className="text-xs text-gray-600 hover:text-red-500 transition mt-2 font-bold uppercase"
                            onClick={clearAll}
                        > 
                            Erase History
                        </button>
                        {/* Logout Button */}
                        <button
                            onClick={handleLogout}
                            className="btn btn-outline-danger border-0 d-flex align-items-center justify-content-center gap-2 w-100 py-2 rounded-3 mt-2 mb-3 shadow-hover"
                        >
                            <LogOut size={20} />
                            <span className="fw-semibold">Logout</span>
                        </button>
                    </form>
                </aside>

                {/* --- MAIN CONTENT --- */}
                <section className="p-10 flex flex-col h-full overflow-hidden">
                    <header className="flex justify-between items-start mb-8">
                        <div>
                            <h2 className="text-4xl font-bold">Executive Summary</h2>
                            <div className="flex gap-4 items-center">
                                {/* Month Filter */}
                                <select
                                    value={selectedMonth}
                                    onChange={(e) => setSelectedMonth(e.target.value)}
                                    className="bg-white/5 border border-white/10 text-white text-xs p-1 rounded"
                                >
                                    <option value="all">All Months</option>
                                    <option value="0">January</option>
                                    <option value="1">February</option>
                                    <option value="2">March</option>
                                    <option value="3">April</option>
                                    <option value="4">May</option>
                                    <option value="5">June</option>
                                    <option value="6">July</option>
                                    <option value="7">August</option>
                                    <option value="8">September</option>
                                    <option value="9">October</option>
                                    <option value="10">November</option>
                                    <option value="11">December</option>
                                </select>

                                {/* Year Filter */}
                                <select
                                    value={selectedYear}
                                    onChange={(e) => setSelectedYear(e.target.value)}
                                    className="bg-white/5 border border-white/10 text-white text-xs p-1 rounded cursor-pointer outline-none hover:bg-white/10"
                                >
                                    <option value="all">All Years</option>

                                    {/* Dynamic Years Mapping */}
                                    {availableYears.map((year) => (
                                        <option key={year} value={year}>
                                            {year}
                                        </option>
                                    ))}
                                </select>
                                <button
                                    type="button"
                                    onClick={downloadCSV}
                                    className="group relative w-full flex items-center justify-center gap-3 px-4 py-3 
                                             bg-gradient-to-r from-emerald-600/10 to-emerald-500/5 
                                               hover:from-emerald-600/20 hover:to-emerald-500/10 
                                             border border-emerald-500/20 hover:border-emerald-500/40 
                                             rounded-xl text-emerald-500 text-[11px] font-bold uppercase tracking-[0.12em] 
                                              transition-all duration-300 shadow-lg shadow-emerald-900/10 
                                             active:scale-[0.98] mt-4 mb-2"
                                >
                                    {/* Subtle Glow Effect on Hover */}
                                    <div className="absolute inset-0 rounded-xl bg-emerald-500/5 opacity-0 group-hover:opacity-100 blur-md transition-opacity"></div>

                                    <FileSpreadsheet size={16} className="group-hover:rotate-12 transition-transform duration-300" />
                                    <span className="relative z-10">Export CSV Report</span>
                                </button>
                            </div>
                        </div>

                        <div className="flex flex-col items-end">
                            <div className="flex gap-10">
                                <div className="text-right">
                                    <p className="text-xs text-gray-500 uppercase font-bold tracking-widest">Total P&L</p>
                                    <p className={`text-3xl font-bold font-mono ${totalPnL >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                        {totalPnL >= 0 ? `+$${totalPnL.toFixed(2)}` : `-$${Math.abs(totalPnL).toFixed(2)}`}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <p className="text-xs text-gray-500 uppercase font-bold tracking-widest">Win Rate</p>
                                    <p className="text-3xl font-bold font-mono">{winRate}%</p>
                                </div>
                            </div>
                            <p className="text-[11px] text-white bg-black border border-white/20 font-bold tracking-[0.15em] mt-3 uppercase font-mono px-4 py-1.5 rounded-lg shadow-2xl">
                                SHOWING: {
                                    selectedMonth === "all" && selectedYear === "all"
                                        ? "ALL TIME"
                                        : `${selectedMonth !== "all" ? monthNames[selectedMonth] : "ALL MONTHS"} ${selectedYear !== "all" ? selectedYear : ""}`
                                }
                            </p>
                            {/* Strategy Filter */}
    <select
        value={selectedStrategy}
        onChange={(e) => setSelectedStrategy(e.target.value)}
        className="bg-white/5 border border-white/10 text-white text-[10px] p-1.5 rounded uppercase font-bold outline-none hover:bg-white/10"
    >
        <option value="all">All Strategies</option>
        <option value="200 EMA">200 EMA</option>
        <option value="9/20 EMA (30 min.)">9/20 EMA</option>
        <option value="1 Hour Rejection">1 Hour Rej.</option>
    </select>

    {/* Emotion Filter */}
    <select
        value={selectedEmotion}
        onChange={(e) => setSelectedEmotion(e.target.value)}
        className="bg-white/5 border border-white/10 text-white text-[10px] p-1.5 rounded uppercase font-bold outline-none hover:bg-white/10"
    >
        <option value="all">All Emotions</option>
        <option value="Neutral">😐 Neutral</option>
        <option value="Greedy">🤑 Greedy</option>
        <option value="Fearful">😨 Fearful</option>
        <option value="Disciplined">🎯 Disciplined</option>
        <option value="Revenge">😡 Revenge</option>
    </select>
                        </div>
                    </header>

                    {/* --- STAT CARDS --- */}
                    <div className="grid grid-cols-3 gap-6 mb-8">
                        <div className="bg-white/5 p-6 rounded-2xl border border-white/5">
                            <p className="text-xs text-gray-500 uppercase font-bold mb-1">Total Trades</p>
                            <p className="text-2xl font-bold font-mono">{totalTrades}</p>
                        </div>
                        <div className="bg-white/5 p-6 rounded-2xl border-l-4 border-green-500">
                            <p className="text-xs text-green-500 uppercase font-bold mb-1">Wins</p>
                            <p className="text-2xl font-bold font-mono text-green-400">{winTrades}</p>
                        </div>
                        <div className="bg-white/5 p-6 rounded-2xl border-l-4 border-red-500">
                            <p className="text-xs text-red-500 uppercase font-bold mb-1">Losses</p>
                            <p className="text-2xl font-bold font-mono text-red-400">{losses}</p>
                        </div>
                    </div>

                    {/* --- TRADES TABLE --- */}
                    <div className="table-wrapper overflow-y-auto pr-2">
                        <table className="w-full text-left border-collapse">
                            <thead className="sticky top-0 bg-[#0a0a0a] z-10 text-gray-500 text-xs uppercase font-bold border-b border-white/10">
                                <tr>
                                    <th className="pb-4">Time Period</th>
                                    <th className="pb-4">Instrument</th>
                                    <th className="pb-4">Strategy</th>
                                    <th className="pb-4">Type</th>
                                    <th className="pb-4">Emotion</th>
                                    <th className="pb-4">Risk:Reward</th>
                                    <th className="pb-4">Result</th>
                                    <th className="pb-4 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="font-mono">
                                {filteredTrades.length > 0 ? (
                                    filteredTrades.map((trade) => (
                                        <tr key={trade.id} className="border-b border-white/5 hover:bg-white/[0.02] transition">
                                            <td className="py-4 text-gray-400">
                                                {/* trade_date ko handle karein */}
                                                {new Date(trade.trade_date).toLocaleDateString('en-GB')}
                                            </td>
                                            <td className="font-bold text-white">{trade.symbol}</td>
                                            <td>
                                                <span className="bg-orange-600/10 text-orange-500 px-2 py-1 rounded text-[10px] border border-orange-600/20">
                                                    {trade.strategy}
                                                </span>
                                            </td>
                                            <td className={trade.type === 'LONG' ? 'text-green-500' : 'text-red-500'}>
                                                {trade.type}
                                            </td>
                                            <td className="py-4">
                                                <span className={`px-2 py-1 rounded-full text-[9px] font-bold border ${trade.emotions === 'Disciplined' ? 'bg-green-500/10 text-green-500 border-green-500/20' :
                                                    trade.emotions === 'Revenge' || trade.emotions === 'Greedy' ? 'bg-red-500/10 text-red-500 border-red-500/20' :
                                                        'bg-blue-500/10 text-blue-500 border-blue-500/20'
                                                    }`}>
                                                    {trade.emotions || 'NEUTRAL'}
                                                </span>
                                            </td>
                                            <td className="text-gray-400">{trade.rr}</td>
                                            <td className={parseFloat(trade.pnl) >= 0 ? 'text-green-400' : 'text-red-400'}>
                                                {parseFloat(trade.pnl) >= 0 ? `+$${trade.pnl}` : `-$${Math.abs(trade.pnl)}`}
                                            </td>
                                            <td className="text-right relative">
                                                {/* --- 3-Dots Button --- */}
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation(); // Taaki window click trigger na ho
                                                        setOpenMenuId(openMenuId === trade.id ? null : trade.id);
                                                    }}
                                                    className="w-10 h-10 inline-flex items-center justify-center hover:bg-white/10 rounded-full text-gray-400 transition-all duration-200"
                                                >
                                                    <span className="text-2xl mb-2">...</span> {/* Ya vertical dots ⋮ use karein */}
                                                </button>

                                                {/* --- Dropdown Menu Box --- */}
                                                {openMenuId === trade.id && (
                                                    <div className="absolute right-0 mt-1 w-32 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl z-[100] overflow-hidden animate-in fade-in zoom-in duration-150">
                                                        <button
                                                            onClick={() => startEdit(trade)}
                                                            className="w-full text-left px-4 py-3 text-[11px] font-bold text-blue-400 hover:bg-blue-500/10 flex items-center gap-2 transition-colors uppercase tracking-wider"
                                                        >
                                                            <span>✏️</span> Edit
                                                        </button>
                                                        <button
                                                            onClick={() => deleteTrade(trade.id)}
                                                            className="w-full text-left px-4 py-2 text-[10px] font-bold text-red-500 hover:bg-red-500/10 border-t border-white/5 uppercase"
                                                        >
                                                            Delete Trade
                                                        </button>
                                                    </div>
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="10" className="py-10 text-center text-gray-500 italic">
                                            No trades found for this month or year.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </main>
    );
};

export default TradingJournal;