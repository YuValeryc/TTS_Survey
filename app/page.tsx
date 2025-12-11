"use client";

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import LandingScreen from '@/app/components/LandingScreen';
import SurveyScreen from '@/app/components/SurveyScreen';
import EndScreen from '@/app/components/EndScreen';

// --- Global Styles for quick setup (usually goes in globals.css) ---
import './globals.css';

interface AudioSample {
  id: number;
  file_url: string;
  type: string;
  reference_url?: string;
}

export default function Home() {
  const [view, setView] = useState<'loading' | 'landing' | 'survey' | 'end'>('loading');
  const [samples, setSamples] = useState<AudioSample[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sessionId, setSessionId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Check if completed
    if (localStorage.getItem('survey_completed') === 'true') {
      setView('end');
      return;
    }

    // Init Session
    setSessionId(crypto.randomUUID());

    // Load Data
    const loadData = async () => {
      try {
        const { data, error } = await supabase.rpc('get_random_samples', { limit_count: 20 });
        if (error) throw error;
        if (!data || data.length === 0) {
          throw new Error("No audio data found in Supabase.");
        }
        setSamples(data);
        setView('landing');
      } catch (err: any) {
        console.error("Supabase Error:", err);
        setError(err.message || "Failed to load data.");
        setView('loading'); // Stay on loading or show error state
      }
    };

    loadData();
  }, []);

  const startSurvey = () => {
    setView('survey');
    setCurrentIndex(0);
  };

  const handleNext = async (mosScore: number, smosScore: number | null) => {
    try {
      const currentSample = samples[currentIndex];

      const { error } = await supabase
        .from('survey_responses')
        .insert({
          session_id: sessionId,
          sample_id: currentSample.id,
          mos_score: mosScore,
          smos_score: smosScore
        });

      if (error) throw error;

      if (currentIndex < samples.length - 1) {
        setCurrentIndex(prev => prev + 1);
      } else {
        localStorage.setItem('survey_completed', 'true');
        setView('end');
      }
    } catch (err) {
      console.error("Error saving response:", err);
      alert("Failed to save response. Please try again.");
    }
  };

  const resetSurvey = () => {
    localStorage.removeItem('survey_completed');
    window.location.reload();
  };

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-red-400 p-4 text-center">
        Error: {error}
      </div>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-950 p-4 font-sans text-slate-100">
      <div className="w-full max-w-2xl">
        {view === 'loading' && (
          <div className="flex flex-col items-center justify-center h-64">
            <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-indigo-500 mb-4"></div>
            <p className="text-slate-400">Loading data...</p>
          </div>
        )}

        {view === 'landing' && (
          <LandingScreen onStart={startSurvey} />
        )}

        {view === 'survey' && samples.length > 0 && (
          <SurveyScreen
            sample={samples[currentIndex]}
            currentIndex={currentIndex}
            total={samples.length}
            onNext={handleNext}
          />
        )}

        {view === 'end' && (
          <EndScreen onReset={resetSurvey} />
        )}
      </div>
    </main>
  );
}
