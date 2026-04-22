import React, { useEffect, useState } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { Save, Sliders, Shield, Zap } from 'lucide-react';

interface SystemConfig {
  attack_sensitivity: number;
  dos_threshold: number;
  probe_threshold: number;
  r2l_threshold: number;
  u2r_threshold: number;
  streaming_speed: number;
}

const DEFAULT_CONFIG: SystemConfig = {
  attack_sensitivity: 50,
  dos_threshold: 1000,
  probe_threshold: 3,
  r2l_threshold: 2,
  u2r_threshold: 1,
  streaming_speed: 1500
};

export const Settings = () => {
  const [config, setConfig] = useState<SystemConfig>(DEFAULT_CONFIG);
  const [isSaving, setIsSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const docRef = doc(db, 'system_config', 'global_settings');
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          setConfig(snap.data() as SystemConfig);
        } else {
          await setDoc(docRef, DEFAULT_CONFIG);
        }
      } catch (err) {
        console.error("Failed to fetch settings", err);
      } finally {
        setLoading(false);
      }
    };
    fetchConfig();
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const docRef = doc(db, 'system_config', 'global_settings');
      await setDoc(docRef, config);
      window.alert("Settings saved successfully!");
    } catch (err) {
      console.error(err);
      window.alert("Failed to save settings.");
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return <div className="p-6 text-slate-400">Loading settings...</div>;
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">Admin Settings</h1>
          <p className="text-slate-400 text-sm">Configure real-time detection parameters and simulation limits.</p>
        </div>
        
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-lg font-medium transition-colors shadow-lg shadow-indigo-600/20 disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {isSaving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Section 1: Detection Sensitivity */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-bold text-white flex items-center gap-2 mb-6">
            <Sliders className="w-5 h-5 text-indigo-400" /> Detection Sensitivity
          </h2>
          
          <div className="space-y-4">
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-sm font-medium text-slate-300">Attack Detection Sensitivity</label>
                <span className="text-sm font-bold text-indigo-400">{config.attack_sensitivity}</span>
              </div>
              <input 
                type="range" 
                min="1" 
                max="100" 
                value={config.attack_sensitivity}
                onChange={(e) => setConfig({...config, attack_sensitivity: parseInt(e.target.value)})}
                className="w-full accent-indigo-500"
              />
              <p className="text-xs text-slate-500 mt-2">
                Adjusts the strictness of the ML classification overrides.
              </p>
            </div>
          </div>
        </div>

        {/* Section 3: Streaming Control */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-bold text-white flex items-center gap-2 mb-6">
            <Zap className="w-5 h-5 text-yellow-500" /> Streaming Control
          </h2>
          
          <div className="space-y-4">
            <label className="text-sm font-medium text-slate-300 block mb-2">Simulation Rendering Speed</label>
            <select 
              value={config.streaming_speed}
              onChange={(e) => setConfig({...config, streaming_speed: parseInt(e.target.value)})}
              className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-4 py-3 outline-none focus:border-indigo-500"
            >
              <option value={2000}>Slow (2000 ms)</option>
              <option value={1500}>Normal (1500 ms)</option>
              <option value={1000}>Fast (1000 ms)</option>
            </select>
            <p className="text-xs text-slate-500 mt-2">
              Changes apply to the active cloud stream delay between pipeline ticks.
            </p>
          </div>
        </div>

        {/* Section 2: Attack Thresholds */}
        <div className="md:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-bold text-white flex items-center gap-2 mb-6">
            <Shield className="w-5 h-5 text-red-400" /> Attack Thresholds
          </h2>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="text-sm font-medium text-slate-300 block mb-2">DoS Packet Size Threshold (Bytes)</label>
              <input 
                type="number" 
                value={config.dos_threshold}
                onChange={(e) => setConfig({...config, dos_threshold: parseInt(e.target.value) || 0})}
                className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-4 py-2 outline-none focus:border-indigo-500"
              />
            </div>
            
            <div>
              <label className="text-sm font-medium text-slate-300 block mb-2">Probe Request Frequency Threshold</label>
              <input 
                type="number" 
                value={config.probe_threshold}
                onChange={(e) => setConfig({...config, probe_threshold: parseInt(e.target.value) || 0})}
                className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-4 py-2 outline-none focus:border-indigo-500"
              />
            </div>
            
            <div>
              <label className="text-sm font-medium text-slate-300 block mb-2">R2L Attempt Threshold</label>
              <input 
                type="number" 
                value={config.r2l_threshold}
                onChange={(e) => setConfig({...config, r2l_threshold: parseInt(e.target.value) || 0})}
                className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-4 py-2 outline-none focus:border-indigo-500"
              />
            </div>
            
            <div>
              <label className="text-sm font-medium text-slate-300 block mb-2">U2R Privilege Escalation Threshold</label>
              <input 
                type="number" 
                value={config.u2r_threshold}
                onChange={(e) => setConfig({...config, u2r_threshold: parseInt(e.target.value) || 0})}
                className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-4 py-2 outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
