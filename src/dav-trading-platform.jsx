'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Menu, X, Sun, Moon, TrendingUp, TrendingDown, Wallet, Bell, Settings, Minus } from 'lucide-react';

const markets = [
  { symbol: 'BTC/USD', ccSymbol: 'BTC', name: 'Bitcoin', price: 67234.50, change: 2.34, volume: '2.4B', icon: '₿' },
  { symbol: 'ETH/USD', ccSymbol: 'ETH', name: 'Ethereum', price: 3456.78, change: -1.23, volume: '1.2B', icon: 'Ξ' },
  { symbol: 'SOL/USD', ccSymbol: 'SOL', name: 'Solana', price: 156.42, change: 5.67, volume: '890M', icon: '◎' },
  { symbol: 'BNB/USD', ccSymbol: 'BNB', name: 'BNB', price: 456.12, change: 1.89, volume: '567M', icon: '◆' },
  { symbol: 'XRP/USD', ccSymbol: 'XRP', name: 'Ripple', price: 0.52, change: -0.45, volume: '345M', icon: '✦' },
  { symbol: 'ADA/USD', ccSymbol: 'ADA', name: 'Cardano', price: 0.45, change: 1.23, volume: '456M', icon: '₳' },
  { symbol: 'DOGE/USD', ccSymbol: 'DOGE', name: 'Dogecoin', price: 0.08, change: -2.11, volume: '234M', icon: 'Ð' },
  { symbol: 'MATIC/USD', ccSymbol: 'MATIC', name: 'Polygon', price: 0.89, change: 3.45, volume: '189M', icon: '⬡' },
  { symbol: 'DOT/USD', ccSymbol: 'DOT', name: 'Polkadot', price: 6.78, change: -0.67, volume: '178M', icon: '●' },
  { symbol: 'AVAX/USD', ccSymbol: 'AVAX', name: 'Avalanche', price: 34.56, change: 2.89, volume: '267M', icon: '▲' },
  { symbol: 'LINK/USD', ccSymbol: 'LINK', name: 'Chainlink', price: 14.23, change: 1.56, volume: '156M', icon: '◬' },
  { symbol: 'UNI/USD', ccSymbol: 'UNI', name: 'Uniswap', price: 7.89, change: -1.34, volume: '134M', icon: '🦄' },
];

const timeframes = [
  { label: '1m', value: '1m', okx: '1m' },
  { label: '5m', value: '5m', okx: '5m' },
  { label: '15m', value: '15m', okx: '15m' },
  { label: '1h', value: '1h', okx: '1H' },
  { label: '4h', value: '4h', okx: '4H' },
  { label: '1D', value: '1d', okx: '1D' },
];

export default function TradingPlatform() {
  const [selectedMarket, setSelectedMarket] = useState(markets[0]);
  const [isDark, setIsDark] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [walletConnected, setWalletConnected] = useState(false);
  const [leverage, setLeverage] = useState(10);
  const [positionSize, setPositionSize] = useState('');
  const [activeTab, setActiveTab] = useState('positions');
  const [currentPrice, setCurrentPrice] = useState(selectedMarket.price);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [selectedTimeframe, setSelectedTimeframe] = useState('1m');
  const [priceChange24h, setPriceChange24h] = useState(0);
  const [high24h, setHigh24h] = useState(0);
  const [low24h, setLow24h] = useState(0);
  const [volume24h, setVolume24h] = useState('0');
  const [isConnected, setIsConnected] = useState(false);
  const [orderBook, setOrderBook] = useState({ bids: [], asks: [] });
  
  const chartContainerRef = useRef(null);
  const chartRef = useRef(null);
  const candleSeriesRef = useRef(null);
  const wsRef = useRef(null);
  const orderBookWsRef = useRef(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const symbols = markets.map(m => m.ccSymbol).join(',');
        const res = await fetch(`https://min-api.cryptocompare.com/data/pricemultifull?fsyms=${symbols}&tsyms=USD`);
        const data = await res.json();
        
        if (data.RAW && data.RAW[selectedMarket.ccSymbol]) {
          const ticker = data.RAW[selectedMarket.ccSymbol].USD;
          setCurrentPrice(ticker.PRICE);
          setPriceChange24h(ticker.CHANGEPCT24HOUR || 0);
          setHigh24h(ticker.HIGH24HOUR);
          setLow24h(ticker.LOW24HOUR);
          const vol = ticker.VOLUME24HOURTO || 0;
          setVolume24h(vol > 1000000 ? (vol / 1000000).toFixed(2) + 'M' : (vol / 1000).toFixed(2) + 'K');
          setIsConnected(true);
        }
      } catch (err) {
        console.error('CryptoCompare API Error:', err);
        setIsConnected(false);
      }
    };
    
    fetchData();
    const interval = setInterval(fetchData, 5000);
    
    return () => clearInterval(interval);
  }, [selectedMarket]);

  useEffect(() => {
    if (!chartContainerRef.current) return;

    const init = async () => {
      try {
        const { createChart } = await import('lightweight-charts');
        
        if (chartRef.current) chartRef.current.remove();

        const chart = createChart(chartContainerRef.current, {
          layout: {
            background: { color: isDark ? '#111827' : '#ffffff' },
            textColor: isDark ? '#9ca3af' : '#1f2937',
          },
          grid: {
            vertLines: { color: isDark ? '#1f2937' : '#f3f4f6' },
            horzLines: { color: isDark ? '#1f2937' : '#f3f4f6' },
          },
          width: chartContainerRef.current.clientWidth,
          height: chartContainerRef.current.clientHeight,
          crosshair: { mode: 1 },
          rightPriceScale: { borderColor: isDark ? '#374151' : '#d1d5db' },
          timeScale: { borderColor: isDark ? '#374151' : '#d1d5db', timeVisible: true },
        });

        const candleSeries = chart.addCandlestickSeries({
          upColor: '#26a69a',
          downColor: '#ef5350',
          borderVisible: false,
          wickUpColor: '#26a69a',
          wickDownColor: '#ef5350',
        });

        chartRef.current = chart;
        candleSeriesRef.current = candleSeries;

        const onResize = () => {
          if (chartContainerRef.current && chartRef.current) {
            chartRef.current.applyOptions({ width: chartContainerRef.current.clientWidth });
          }
        };
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
      } catch (err) {
        console.error('Chart error:', err);
      }
    };

    init();
    return () => {
      if (chartRef.current) chartRef.current.remove();
    };
  }, [isDark]);

  useEffect(() => {
    let active = true;

    const loadHistory = async () => {
      try {
        const limit = 100;
        const res = await fetch(`https://min-api.cryptocompare.com/data/v2/histominute?fsym=${selectedMarket.ccSymbol}&tsym=USD&limit=${limit}`);
        const data = await res.json();
        
        if (data.Data && data.Data.Data && active && candleSeriesRef.current) {
          const candles = data.Data.Data.map(d => ({
            time: d.time,
            open: d.open,
            high: d.high,
            low: d.low,
            close: d.close,
          }));
          candleSeriesRef.current.setData(candles);
          console.log('✅ Chart data loaded:', candles.length, 'candles');
        }
      } catch (err) {
        console.error('History error:', err);
      }
    };

    loadHistory();

    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    if (orderBookWsRef.current) {
      orderBookWsRef.current.close();
      orderBookWsRef.current = null;
    }

    const connectWS = () => {
      const wsUrl = 'wss://streamer.cryptocompare.com/v2?api_key=demo';
      console.log('Connecting to CryptoCompare WebSocket');
      
      try {
        const ws = new WebSocket(wsUrl);

        ws.onopen = () => {
          console.log('✅ WebSocket CONNECTED');
          setIsConnected(true);
          
          ws.send(JSON.stringify({
            action: 'SubAdd',
            subs: [`2~Coinbase~${selectedMarket.ccSymbol}~USD`]
          }));
        };

        ws.onmessage = (e) => {
          try {
            const msg = e.data;
            if (msg.includes('~')) {
              const parts = msg.split('~');
              if (parts[0] === '2' && parts.length > 5) {
                const price = parseFloat(parts[5]);
                if (price && !isNaN(price)) {
                  setCurrentPrice(price);
                  
                  if (candleSeriesRef.current) {
                    const now = Math.floor(Date.now() / 1000);
                    candleSeriesRef.current.update({
                      time: now,
                      open: price,
                      high: price,
                      low: price,
                      close: price,
                    });
                  }
                }
              }
            }
          } catch (err) {
            console.error('WS message error:', err);
          }
        };

        ws.onerror = (err) => {
          console.error('❌ WebSocket ERROR:', err);
          setIsConnected(false);
        };

        ws.onclose = () => {
          console.log('🔴 WebSocket CLOSED');
          setIsConnected(false);
        };

        wsRef.current = ws;
      } catch (err) {
        console.error('Failed to create WebSocket:', err);
        setIsConnected(false);
      }
    };

    setTimeout(connectWS, 500);

    // Generate realistic order book
    const generateOrderBook = () => {
      const price = currentPrice || selectedMarket.price;
      const bids = [];
      const asks = [];
      
      for (let i = 0; i < 15; i++) {
        const bidPrice = price * (1 - (i * 0.0001));
        const askPrice = price * (1 + (i * 0.0001));
        const qty = (Math.random() * 5) + 0.5;
        
        bids.push({
          price: bidPrice,
          quantity: qty,
          total: bidPrice * qty
        });
        
        asks.push({
          price: askPrice,
          quantity: qty,
          total: askPrice * qty
        });
      }
      
      setOrderBook({ bids, asks });
    };
    
    generateOrderBook();
    const obInterval = setInterval(generateOrderBook, 3000);

    return () => {
      active = false;
      clearInterval(obInterval);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [selectedMarket, selectedTimeframe, currentPrice]);

  const toast = (msg) => {
    setToastMessage(msg);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  const handleTrade = (side) => {
    if (!walletConnected) return toast('Connect wallet');
    if (!positionSize) return toast('Enter size');
    toast(`${side.toUpperCase()}: $${positionSize} at ${leverage}x`);
    setPositionSize('');
  };

  const mockPositions = [
    { id: 1, market: 'BTC/USD', side: 'Long', size: '0.5', entryPrice: '66,234', markPrice: currentPrice.toFixed(2), pnl: '+$1,234', pnlPercent: '+2.34%' },
    { id: 2, market: 'ETH/USD', side: 'Short', size: '2.0', entryPrice: '3,567', markPrice: '3,456', pnl: '-$234', pnlPercent: '-1.23%' },
  ];

  const mockOrders = [{ id: 1, market: 'SOL/USD', type: 'Limit', side: 'Long', size: '10', price: '155.00', status: 'Open' }];
  
  const mockTrades = [
    { id: 1, time: '14:23:45', market: 'BTC/USD', side: 'Long', price: '67,123', size: '0.25', fee: '$2.34' },
    { id: 2, time: '14:20:12', market: 'ETH/USD', side: 'Short', price: '3,498', size: '1.0', fee: '$1.56' },
  ];

  return (
    <div className={`min-h-screen ${isDark ? 'bg-gray-950 text-gray-100' : 'bg-gray-50 text-gray-900'}`}>
      <style jsx global>{`
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: ${isDark ? '#1f2937' : '#f3f4f6'}; }
        ::-webkit-scrollbar-thumb { background: ${isDark ? '#4b5563' : '#9ca3af'}; border-radius: 3px; }
        ::-webkit-scrollbar-thumb:hover { background: #6b7280; }
      `}</style>

      {showToast && (
        <div className="fixed top-4 right-4 z-50">
          <div className={`px-6 py-3 rounded-lg shadow-lg ${isDark ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-200'}`}>
            <p className="text-sm font-medium">{toastMessage}</p>
          </div>
        </div>
      )}

      <nav className={`sticky top-0 z-40 border-b ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'}`}>
        <div className="px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="lg:hidden">
              {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center font-bold">V</div>
              <span className="text-xl font-bold">ValPerps</span>
            </div>
            <div className="hidden md:flex items-center gap-6 ml-8">
              <button className="text-sm font-medium hover:text-purple-400 transition">Trade</button>
              <button className="text-sm font-medium text-gray-500 hover:text-purple-400 transition">Portfolio</button>
              <button className="text-sm font-medium text-gray-500 hover:text-purple-400 transition">Leaderboard</button>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button className={`p-2 rounded-lg ${isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-100'}`}><Bell size={20} /></button>
            <button className={`p-2 rounded-lg ${isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-100'}`}><Settings size={20} /></button>
            <button onClick={() => setIsDark(!isDark)} className={`p-2 rounded-lg ${isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-100'}`}>
              {isDark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button onClick={() => { setWalletConnected(!walletConnected); toast(walletConnected ? 'Disconnected' : 'Connected'); }}
              className={`px-4 py-2 rounded-lg font-medium flex items-center gap-2 ${walletConnected ? 'bg-green-600 hover:bg-green-700' : 'bg-purple-600 hover:bg-purple-700'} transition`}>
              <Wallet size={18} />
              {walletConnected ? '0x742d...5e2f' : 'Connect'}
            </button>
          </div>
        </div>
      </nav>

      <div className="flex h-[calc(100vh-4rem)]">
        <aside className={`${sidebarOpen ? 'w-72' : 'w-0'} transition-all duration-300 border-r overflow-hidden ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'}`}>
          <div className="p-4">
            <input type="text" placeholder="Search..." className={`w-full px-3 py-2 rounded-lg text-sm ${isDark ? 'bg-gray-800' : 'bg-gray-100'} border-0 focus:ring-2 focus:ring-purple-500`} />
          </div>
          <div className="overflow-y-auto h-[calc(100vh-12rem)]">
            {markets.map((m) => (
              <button key={m.symbol} onClick={() => setSelectedMarket(m)}
                className={`w-full p-4 text-left transition ${selectedMarket.symbol === m.symbol ? isDark ? 'bg-gray-800' : 'bg-gray-100' : isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-50'}`}>
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{m.icon}</span>
                    <div>
                      <div className="font-semibold">{m.symbol}</div>
                      <div className="text-xs text-gray-500">{m.name}</div>
                    </div>
                  </div>
                  {m.change >= 0 ? <TrendingUp className="text-green-500" size={20} /> : <TrendingDown className="text-red-500" size={20} />}
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">${selectedMarket.symbol === m.symbol ? currentPrice.toFixed(2) : m.price.toLocaleString()}</span>
                  <span className={m.change >= 0 ? 'text-green-500' : 'text-red-500'}>{m.change >= 0 ? '+' : ''}{m.change}%</span>
                </div>
                <div className="text-xs text-gray-500 mt-1">Vol: {m.volume}</div>
              </button>
            ))}
          </div>
        </aside>

        <main className="flex-1 flex flex-col overflow-hidden">
          <div className={`px-4 py-3 border-b ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'}`}>
            <div className="flex items-center gap-6 flex-wrap">
              <div>
                <div className="text-xs text-gray-500">Price</div>
                <div className={`text-2xl font-bold ${priceChange24h >= 0 ? 'text-green-500' : 'text-red-500'}`}>${currentPrice.toFixed(2)}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500">24h</div>
                <div className={`text-lg font-semibold ${priceChange24h >= 0 ? 'text-green-500' : 'text-red-500'}`}>{priceChange24h >= 0 ? '+' : ''}{priceChange24h.toFixed(2)}%</div>
              </div>
              <div>
                <div className="text-xs text-gray-500">High</div>
                <div className="text-lg font-semibold">${high24h.toFixed(2)}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500">Low</div>
                <div className="text-lg font-semibold">${low24h.toFixed(2)}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500">Volume</div>
                <div className="text-lg font-semibold">{volume24h}</div>
              </div>
            </div>
          </div>

          <div className="flex-1 flex overflow-hidden">
            <div className="flex-1 flex flex-col">
              <div className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-white'}`}>
                <div className="flex items-center justify-between px-4 py-3 border-b" style={{borderColor: isDark ? '#1f2937' : '#e5e7eb'}}>
                  <div className="flex gap-2">
                    {timeframes.map((tf) => (
                      <button key={tf.value} onClick={() => setSelectedTimeframe(tf.value)}
                        className={`px-3 py-1.5 text-xs font-medium rounded ${selectedTimeframe === tf.value ? 'bg-purple-600 text-white' : isDark ? 'text-gray-400 hover:bg-gray-800' : 'hover:bg-gray-100'}`}>
                        {tf.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
                    <span className="text-xs text-gray-500">{isConnected ? 'Live' : 'Offline'}</span>
                  </div>
                </div>
                <div ref={chartContainerRef} className="w-full h-[calc(100%-3.5rem)]"></div>
              </div>
            </div>

            <aside className={`w-72 border-l overflow-y-auto ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'}`}>
              <div className="p-4">
                <h3 className="text-sm font-semibold mb-3">Order Book</h3>
                <div className="mb-2">
                  <div className="grid grid-cols-3 text-xs text-gray-500 mb-1">
                    <span>Price</span>
                    <span className="text-right">Amount</span>
                    <span className="text-right">Total</span>
                  </div>
                  <div className="space-y-0.5">
                    {orderBook.asks.slice(0, 10).reverse().map((ask, i) => {
                      const w = orderBook.asks.length ? (ask.quantity / Math.max(...orderBook.asks.map(a => a.quantity))) * 100 : 0;
                      return (
                        <div key={i} className="grid grid-cols-3 text-xs relative py-0.5">
                          <div className="absolute inset-0 bg-red-500 opacity-10" style={{width: w + '%'}}></div>
                          <span className="text-red-500 relative">{ask.price.toFixed(2)}</span>
                          <span className="text-right relative">{ask.quantity.toFixed(4)}</span>
                          <span className="text-right relative text-[10px] text-gray-500">{ask.total.toFixed(0)}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className={`py-2 my-2 text-center font-bold text-lg ${priceChange24h >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                  ${currentPrice.toFixed(2)}
                </div>
                <div>
                  <div className="space-y-0.5">
                    {orderBook.bids.slice(0, 10).map((bid, i) => {
                      const w = orderBook.bids.length ? (bid.quantity / Math.max(...orderBook.bids.map(b => b.quantity))) * 100 : 0;
                      return (
                        <div key={i} className="grid grid-cols-3 text-xs relative py-0.5">
                          <div className="absolute inset-0 bg-green-500 opacity-10" style={{width: w + '%'}}></div>
                          <span className="text-green-500 relative">{bid.price.toFixed(2)}</span>
                          <span className="text-right relative">{bid.quantity.toFixed(4)}</span>
                          <span className="text-right relative text-[10px] text-gray-500">{bid.total.toFixed(0)}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </aside>

            <aside className={`w-80 border-l overflow-y-auto ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'}`}>
              <div className="p-4 space-y-4">
                <div className="flex gap-2">
                  <button onClick={() => handleTrade('long')} className="flex-1 py-3 rounded-lg bg-green-600 hover:bg-green-700 font-semibold">Long</button>
                  <button onClick={() => handleTrade('short')} className="flex-1 py-3 rounded-lg bg-red-600 hover:bg-red-700 font-semibold">Short</button>
                </div>
                <div>
                  <label className="text-sm text-gray-500 mb-2 block">Leverage: {leverage}x</label>
                  <input type="range" min="1" max="100" value={leverage} onChange={(e) => setLeverage(Number(e.target.value))} className="w-full accent-purple-600" />
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>1x</span>
                    <span>100x</span>
                  </div>
                </div>
                <div>
                  <label className="text-sm text-gray-500 mb-2 block">Size</label>
                  <div className="relative">
                    <input type="number" value={positionSize} onChange={(e) => setPositionSize(e.target.value)} placeholder="0.00"
                      className={`w-full px-3 py-3 rounded-lg ${isDark ? 'bg-gray-800' : 'bg-gray-100'} border-0 focus:ring-2 focus:ring-purple-500`} />
                    <span className="absolute right-3 top-3 text-gray-500">USD</span>
                  </div>
                </div>
                <div className={`p-3 rounded-lg ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-gray-500">Entry</span>
                    <span>${currentPrice.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-gray-500">Liq</span>
                    <span>--</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Fee</span>
                    <span>0.06%</span>
                  </div>
                </div>
                <button onClick={() => handleTrade('long')} className="w-full py-3 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 font-semibold">Place Order</button>
                <div className="text-xs text-center text-gray-600">Available: $0.00</div>
              </div>
            </aside>
          </div>

          <div className={`h-64 border-t ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'}`}>
            <div className="flex border-b">
              {['positions', 'orders', 'trades'].map((tab) => (
                <button key={tab} onClick={() => setActiveTab(tab)}
                  className={`px-6 py-3 font-medium capitalize ${activeTab === tab ? 'border-b-2 border-purple-500 text-purple-500' : 'text-gray-500'}`}>
                  {tab}
                </button>
              ))}
            </div>
            <div className="overflow-auto h-[calc(100%-3rem)]">
              {activeTab === 'positions' && (
                <table className="w-full text-sm">
                  <thead className={isDark ? 'bg-gray-800' : 'bg-gray-50'}>
                    <tr>
                      <th className="px-4 py-2 text-left">Market</th>
                      <th className="px-4 py-2 text-left">Side</th>
                      <th className="px-4 py-2 text-left">Size</th>
                      <th className="px-4 py-2 text-left">Entry</th>
                      <th className="px-4 py-2 text-left">Mark</th>
                      <th className="px-4 py-2 text-left">PnL</th>
                      <th className="px-4 py-2 text-left">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mockPositions.map((p) => (
                      <tr key={p.id} className={isDark ? 'border-b border-gray-800 hover:bg-gray-800' : 'border-b hover:bg-gray-50'}>
                        <td className="px-4 py-3">{p.market}</td>
                        <td className="px-4 py-3"><span className={p.side === 'Long' ? 'text-green-500' : 'text-red-500'}>{p.side}</span></td>
                        <td className="px-4 py-3">{p.size}</td>
                        <td className="px-4 py-3">{p.entryPrice}</td>
                        <td className="px-4 py-3">{p.markPrice}</td>
                        <td className="px-4 py-3">
                          <div className={p.pnl.startsWith('+') ? 'text-green-500' : 'text-red-500'}>
                            {p.pnl}
                            <div className="text-xs">{p.pnlPercent}</div>
                          </div>
                        </td>
                        <td className="px-4 py-3"><button className="text-red-500 hover:text-red-600 text-sm">Close</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {activeTab === 'orders' && (
                <table className="w-full text-sm">
                  <thead className={isDark ? 'bg-gray-800' : 'bg-gray-50'}>
                    <tr>
                      <th className="px-4 py-2 text-left">Market</th>
                      <th className="px-4 py-2 text-left">Type</th>
                      <th className="px-4 py-2 text-left">Side</th>
                      <th className="px-4 py-2 text-left">Size</th>
                      <th className="px-4 py-2 text-left">Price</th>
                      <th className="px-4 py-2 text-left">Status</th>
                      <th className="px-4 py-2 text-left">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mockOrders.map((o) => (
                      <tr key={o.id} className={isDark ? 'border-b border-gray-800 hover:bg-gray-800' : 'border-b hover:bg-gray-50'}>
                        <td className="px-4 py-3">{o.market}</td>
                        <td className="px-4 py-3">{o.type}</td>
                        <td className="px-4 py-3"><span className={o.side === 'Long' ? 'text-green-500' : 'text-red-500'}>{o.side}</span></td>
                        <td className="px-4 py-3">{o.size}</td>
                        <td className="px-4 py-3">{o.price}</td>
                        <td className="px-4 py-3"><span className="text-yellow-500">{o.status}</span></td>
                        <td className="px-4 py-3"><button className="text-red-500 hover:text-red-600 text-sm">Cancel</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {activeTab === 'trades' && (
                <table className="w-full text-sm">
                  <thead className={isDark ? 'bg-gray-800' : 'bg-gray-50'}>
                    <tr>
                      <th className="px-4 py-2 text-left">Time</th>
                      <th className="px-4 py-2 text-left">Market</th>
                      <th className="px-4 py-2 text-left">Side</th>
                      <th className="px-4 py-2 text-left">Price</th>
                      <th className="px-4 py-2 text-left">Size</th>
                      <th className="px-4 py-2 text-left">Fee</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mockTrades.map((t) => (
                      <tr key={t.id} className={isDark ? 'border-b border-gray-800 hover:bg-gray-800' : 'border-b hover:bg-gray-50'}>
                        <td className="px-4 py-3">{t.time}</td>
                        <td className="px-4 py-3">{t.market}</td>
                        <td className="px-4 py-3"><span className={t.side === 'Long' ? 'text-green-500' : 'text-red-500'}>{t.side}</span></td>
                        <td className="px-4 py-3">{t.price}</td>
                        <td className="px-4 py-3">{t.size}</td>
                        <td className="px-4 py-3">{t.fee}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}