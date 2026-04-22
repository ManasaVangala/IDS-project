import { collection, query, orderBy, limit, onSnapshot, doc, updateDoc, writeBatch, getDocs } from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import axios from 'axios';
import { db } from '../firebase';
import { TrafficRecord, Alert } from '../types';
import { processSingleTick, getStreamingSpeed } from '../lib/simulation';
import { explainThreat } from '../lib/gemini';
import { Activity, ShieldAlert, Shield, Play, Square, ActivitySquare, AlertTriangle, Crosshair, Upload } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { format } from 'date-fns';
import { useAuth } from '../contexts/AuthContext';
import clsx from 'clsx';
import Papa from 'papaparse';
import React, { useEffect, useState, useRef } from 'react';



export const Dashboard = () => {
  const { currentUser } = useAuth();
  const [traffic, setTraffic] = useState<TrafficRecord[]>([]);
  const [graphData, setGraphData] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [selectedTraffic, setSelectedTraffic] = useState<TrafficRecord | null>(null);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [isExplaining, setIsExplaining] = useState(false);
  const [isCloudStreaming, setIsCloudStreaming] = useState(false);
  const streamIntervalRef = useRef<number | null>(null);
  const datasetIndexRef = useRef(0);

  useEffect(() => {
    // Listen to latest traffic logs and strictly compute ALL metrics sequentially purely from this SINGLE SOURCE TRUTH
    const q = query(collection(db, 'traffic_logs'), orderBy('timestamp', 'desc'), limit(25));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const trafficData: TrafficRecord[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        trafficData.push({ 
          id: doc.id,
          timestamp: data.timestamp,
          sourceIp: data.source_ip,
          destIp: '10.0.0.5',
          protocol: data.protocol,
          bytes: data.packet_size,
          type: data.traffic_type === 'attack' ? 'Attack' : 'Normal',
          attackType: data.attack_type,
          confidenceScore: data.confidence,
          severity: data.severity,
          isFlagged: data.traffic_type === 'attack'
        } as TrafficRecord);
      });
      setTraffic(trafficData.reverse()); // Reverse for chronological order in chart
      
      // Update Graph Array State incrementally mapping docChanges
      setGraphData(prev => {
        let newData = [...prev];
        const addedChanges = snapshot.docChanges().filter(c => c.type === 'added');
        // Sort chronologically ascending to safely plot points sequentially forward
        const sortedAdded = addedChanges.sort((a, b) => a.doc.data().timestamp - b.doc.data().timestamp);
        
        sortedAdded.forEach(change => {
          const docId = change.doc.id;
          const d = change.doc.data();
          if (!newData.find(item => item.id === docId)) {
            newData.push({
              id: docId,
              timestamp: d.timestamp,
              time: format(d.timestamp, 'HH:mm:ss') + `.${d.packet_size}`, // Make key completely unique to prevent X-Axis squash collapse
              displayTime: format(d.timestamp, 'HH:mm:ss'),
              bytes: d.packet_size,
              isAttack: d.traffic_type === 'attack' ? 1 : 0
            });
          }
        });
        
        // Remove oldest if exceeding rolling window limit (e.g., 25 limit mapped)
        if (newData.length > 25) {
          newData = newData.slice(newData.length - 25);
        }
        return newData;
      });
    });

    // Listen to latest alerts
    const alertsQuery = query(collection(db, 'alerts'), orderBy('timestamp', 'desc'), limit(5));
    const alertsUnsubscribe = onSnapshot(alertsQuery, (snapshot) => {
      const alertsData: Alert[] = [];
      snapshot.forEach((doc) => {
        alertsData.push({ id: doc.id, ...doc.data() } as Alert);
      });
      setAlerts(alertsData);
    });

    return () => {
      unsubscribe();
      alertsUnsubscribe();
      if (streamIntervalRef.current) {
        window.clearInterval(streamIntervalRef.current);
        streamIntervalRef.current = null;
      }
    };
  }, []);

  const handleStartStream = () => {
    if (streamIntervalRef.current) return;
    setIsCloudStreaming(true);
    
    streamIntervalRef.current = window.setInterval(async () => {
      try {
        console.log(`[Interval Tick] Processing dataset at absolute index: ${datasetIndexRef.current}`);
        const nextIndex = await processSingleTick(datasetIndexRef.current);
        datasetIndexRef.current = nextIndex;
      } catch (err) {
        console.error("Stream interval evaluation error", err);
      }
    }, getStreamingSpeed());
  };

  const handleStopStream = () => {
    setIsCloudStreaming(false);
    if (streamIntervalRef.current) {
      window.clearInterval(streamIntervalRef.current);
      streamIntervalRef.current = null;
    }
  };

  const handleExplain = async (record: TrafficRecord) => {
    setSelectedTraffic(record);
    setExplanation(null);
    setIsExplaining(true);
    try {
      const result = await explainThreat(record);
      setExplanation(result);
    } catch (error) {
      console.error(error);
      setExplanation("Failed to generate explanation.");
    } finally {
      setIsExplaining(false);
    }
  };

  const handleBlockIp = async (alert: Alert) => {
    if (currentUser?.role === 'Viewer') return window.alert("Unauthorized");
    
    // Simulate blocking logic
    try {
      await updateDoc(doc(db, 'alerts', alert.id), {
        resolved: true,
        actionTaken: 'Blocked IP'
      });
    } catch (err) {
      console.error(err);
    }
  };

  const totalTraffic = traffic.length;
  // Compute Dashboard metrics directly from ONE pipeline memory map array!
  const attackCount = traffic.filter(t => t.type === 'Attack').length;
  const normalCount = totalTraffic - attackCount;

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">Real-Time Intrusion Detection System</h1>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mt-1.5 text-sm">
            <span className="text-slate-400">Monitoring real-time traffic streams</span>
            <span className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/30 px-2.5 py-0.5 rounded-full font-medium text-xs flex items-center w-fit shadow-[0_0_10px_rgba(99,102,241,0.1)]">
              Simulation based on NSL-KDD dataset patterns
            </span>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <button
            onClick={isCloudStreaming ? handleStopStream : handleStartStream}
            className={clsx(
              "flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all shadow-lg",
              isCloudStreaming
                ? "bg-red-500/10 text-red-500 hover:bg-red-500/20 shadow-red-500/20 cursor-pointer" 
                : "bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-600/20 disabled:opacity-50"
            )}
          >
            {isCloudStreaming ? <Activity className="w-4 h-4 animate-pulse" /> : <Play fill="currentColor" className="w-4 h-4" />}
            {isCloudStreaming ? 'Stop Cloud Stream' : 'Start Cloud Stream'}
          </button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-slate-400">Total Traffic (Recent)</p>
              <h3 className="text-3xl font-bold mt-1 text-white">{totalTraffic}</h3>
            </div>
            <div className="p-3 bg-indigo-500/10 rounded-lg">
              <ActivitySquare className="w-6 h-6 text-indigo-500" />
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-slate-400">Current Threats</p>
              <h3 className="text-3xl font-bold mt-1 text-red-400">{attackCount}</h3>
            </div>
            <div className="p-3 bg-red-500/10 rounded-lg">
              <ShieldAlert className="w-6 h-6 text-red-500" />
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-slate-400">Normal vs Malicious</p>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-3xl font-bold text-emerald-400">{normalCount}</span>
                <span className="text-slate-500">/</span>
                <span className="text-3xl font-bold text-red-400">{attackCount}</span>
              </div>
            </div>
            <div className="p-3 bg-emerald-500/10 rounded-lg">
              <Shield className="w-6 h-6 text-emerald-500" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Chart */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl shadow-sm p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-indigo-400" /> Live Target Traffic Volume
            </h2>
            <div className="flex gap-4 text-xs font-medium text-slate-400">
               <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-indigo-500"></div> Traffic Size</span>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {graphData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-slate-500">Waiting for live traffic stream...</div>
              ) : (
                <LineChart data={graphData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="time" tickFormatter={(val) => val ? String(val).split('.')[0] : ''} stroke="#475569" fontSize={12} tickMargin={10} />
                  <YAxis stroke="#475569" fontSize={12} tickMargin={10} />
                  <RechartsTooltip 
                    labelFormatter={(val) => val ? `Time: ${String(val).split('.')[0]}` : 'Time: Unknown'}
                    contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px' }}
                    itemStyle={{ color: '#e2e8f0' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="bytes" 
                    stroke="#6366f1" 
                    strokeWidth={2}
                    dot={{ r: 3, fill: '#6366f1' }}
                    activeDot={{ r: 5 }} 
                    animationDuration={300}
                  />
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Alerts Panel */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl shadow-sm p-6 flex flex-col h-[400px]">
          <h2 className="text-lg font-bold text-white flex items-center gap-2 mb-4">
            <AlertTriangle className="w-5 h-5 text-amber-500" /> Latest Alerts
          </h2>
          <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
            {alerts.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-500 text-sm">
                No alerts detected.
              </div>
            ) : (
              alerts.map(alert => (
                <div key={alert.id} className={clsx("p-3 rounded-lg border", alert.resolved ? "bg-slate-800/50 border-slate-700" : "bg-red-500/5 border-red-500/20")}>
                  <div className="flex justify-between items-start mb-2">
                    <span className={clsx("text-xs font-bold px-2 py-0.5 rounded-full", 
                      alert.severity === 'High' ? 'bg-red-500/20 text-red-500' :
                      alert.severity === 'Medium' ? 'bg-amber-500/20 text-amber-500' :
                      'bg-yellow-500/20 text-yellow-500'
                    )}>
                      {alert.severity} • {alert.attackType}
                    </span>
                    <span className="text-[10px] text-slate-500">{format(alert.timestamp, 'HH:mm:ss')}</span>
                  </div>
                  <p className="text-sm font-medium text-slate-300">IP: {alert.sourceIp}</p>
                  
                  {!alert.resolved && currentUser?.role !== 'Viewer' && (
                    <div className="mt-3 flex gap-2">
                      <button 
                        onClick={() => handleBlockIp(alert)}
                        className="text-xs bg-slate-800 hover:bg-slate-700 text-white px-3 py-1.5 rounded transition-colors"
                      >
                        Block IP
                      </button>
                    </div>
                  )}
                  {alert.resolved && (
                    <p className="text-xs text-emerald-400 mt-2 flex items-center gap-1">
                      <Shield className="w-3 h-3" /> {alert.actionTaken}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Traffic Table & Details */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl shadow-sm overflow-hidden flex flex-col md:flex-row h-auto md:h-96">
        <div className="w-full md:w-1/2 flex flex-col border-r border-slate-800">
           <div className="p-4 border-b border-slate-800 bg-slate-900/50">
             <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Crosshair className="w-5 h-5 text-slate-400" /> Recent Traffic Log
             </h2>
           </div>
           <div className="flex-1 overflow-y-auto">
             <table className="w-full text-left text-sm whitespace-nowrap">
               <thead className="bg-slate-800/50 text-slate-400 sticky top-0">
                 <tr>
                   <th className="px-4 py-3 font-medium">Time</th>
                   <th className="px-4 py-3 font-medium">Source</th>
                   <th className="px-4 py-3 font-medium">Type</th>
                   <th className="px-4 py-3 font-medium">Action</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-slate-800/50">
                 {traffic.map((record) => (
                   <tr key={record.id} className={clsx("hover:bg-slate-800/20 transition-colors", record.type === 'Attack' ? 'text-red-400' : 'text-slate-300')}>
                     <td className="px-4 py-3 text-slate-400">{format(record.timestamp, 'HH:mm:ss')}</td>
                     <td className="px-4 py-3 font-mono">{record.sourceIp}</td>
                     <td className="px-4 py-3">
                        {record.type === 'Attack' ? (
                          <span className="px-2 py-0.5 rounded text-xs bg-red-400/10 border border-red-400/20">{record.attackType}</span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-xs bg-emerald-400/10 border border-emerald-400/20 text-emerald-400">Normal</span>
                        )}
                     </td>
                     <td className="px-4 py-2">
                        <button 
                          onClick={() => handleExplain(record)}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs px-3 py-1.5 rounded transition-colors"
                        >
                          Analyze
                        </button>
                     </td>
                   </tr>
                 ))}
               </tbody>
             </table>
           </div>
        </div>

        {/* AI Explanation Panel */}
        <div className="w-full md:w-1/2 bg-slate-900 flex flex-col">
          <div className="p-4 border-b border-slate-800 bg-slate-900/50 flex items-center justify-between">
             <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <span className="bg-gradient-to-r from-blue-500 to-indigo-500 text-transparent bg-clip-text">Gemini AI Analysis</span>
             </h2>
             <div className="px-2 py-1 bg-blue-500/10 text-blue-400 text-xs rounded-md border border-blue-500/20">Vertex AI</div>
          </div>
          <div className="flex-1 p-6 overflow-y-auto">
             {!selectedTraffic ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-500 text-center">
                  <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mb-4 border border-slate-700">
                     <ActivitySquare className="w-8 h-8 text-slate-400" />
                  </div>
                  <p>Select a traffic record from the log to<br/>generate an AI-powered threat analysis.</p>
                </div>
             ) : isExplaining ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-400">
                  <div className="w-10 h-10 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin mb-4"></div>
                  <p className="animate-pulse">Analyzing vector signatures and patterns...</p>
                </div>
             ) : explanation ? (
                <div className="prose prose-invert prose-sm max-w-none">
                  {explanation.split('\n').map((line, i) => {
                    if (line.startsWith('**') && line.endsWith('**')) {
                      return <strong key={i} className="block mt-4 mb-2 text-white text-base">{line.replace(/\*\*/g, '')}</strong>;
                    } else if (line.startsWith('- **')) {
                      const match = line.match(/- \*\*([^*]+)\*\*(.+)/);
                      if (match) {
                        return <li key={i}><strong className="text-white">{match[1]}</strong>{match[2]}</li>;
                      }
                    }
                    return <p key={i} className={line === '' ? 'mt-2' : ''}>{line}</p>;
                  })}
                </div>
             ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};
