"use client";

import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

export default function StudentPortal() {
  const [user, setUser] = useState<any>(null);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/");
      } else if (session.user.email?.includes("teacher")) {
        router.push("/dashboard"); 
      }
    };
    checkAuth();
  }, [router]);

  useEffect(() => {
    const fetchResult = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
      if (!user) return setLoading(false);

      const { data: { session } } = await supabase.auth.getSession();
      
      // CHANGED: Now fetching /my-results
      const res = await fetch(`http://127.0.0.1:8000/my-results`, {
        headers: { "Authorization": `Bearer ${session?.access_token}` }
      });

      if (res.ok) {
        setResult(await res.json());
      } else {
        const errData = await res.json();
        setError(errData.detail || "Could not fetch result");
      }
      setLoading(false);
    };
    fetchResult();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = "/";
  };

  if (loading) return <div className="p-8 text-white">Loading...</div>;

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-green-400">🧑‍🎓 Student Portal</h1>
        <button onClick={handleLogout} className="bg-red-600 px-4 py-2 rounded hover:bg-red-700">Log Out</button>
      </div>
      <div className="bg-gray-800 rounded-lg p-6 max-w-md mx-auto shadow-lg">
        <h2 className="text-xl font-bold mb-4">Your Results</h2>
        <p className="text-gray-400 mb-4">Logged in as: {user?.email}</p>
        
        {error ? (
          <div className="bg-red-900 p-4 rounded border border-red-500">
            <p>{error}</p>
          </div>
        ) : result ? (
          <div className="bg-gray-700 p-4 rounded">
            <p><strong>Script ID:</strong> {result.script_id}</p>
            <p><strong>Status:</strong> {result.status}</p>
            {result.status === "Published" ? (
               <p className="text-green-400 mt-2 font-bold">Marks are available!</p>
            ) : (
               <p className="text-yellow-400 mt-2">Waiting for teacher to publish.</p>
            )}
          </div>
        ) : (
          <p>No results found.</p>
        )}
      </div>
    </div>
  );
}