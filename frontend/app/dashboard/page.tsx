"use client";

import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function TeacherDashboard() {
  const [scripts, setScripts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Route Guard
  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/");
        return;
      }
      if (!session.user.email?.includes("teacher")) {
        router.push("/student");
      }
    };
    checkAuth();
  }, [router]);

  // Fetch Data with Error Alerts
  const fetchScripts = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("http://127.0.0.1:8000/all-scripts", {
        headers: { "Authorization": `Bearer ${session.access_token}` }
      });
      
      if (res.ok) {
        const data = await res.json();
        setScripts(data);
      } else {
        const errorData = await res.json();
        // THIS WILL SHOW THE ERROR ON SCREEN
        alert("API ERROR: " + errorData.detail); 
      }
    } catch (error) {
      alert("NETWORK ERROR: Is your FastAPI server running?");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScripts();
  }, []);

  const handlePublish = async (scriptId: number) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    await fetch(`http://127.0.0.1:8000/publish/${scriptId}`, {
      method: "PUT",
      headers: { "Authorization": `Bearer ${session.access_token}` }
    });
    fetchScripts(); 
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = "/";
  };

  if (loading) return <div className="p-8 text-white">Loading...</div>;

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-blue-400">👩‍🏫 Teacher Dashboard</h1>
        <button onClick={handleLogout} className="bg-red-600 px-4 py-2 rounded hover:bg-red-700">Log Out</button>
      </div>
      
      <div className="bg-gray-800 rounded-lg p-6 shadow-lg">
        <h2 className="text-xl font-bold mb-4">Class Answer Scripts</h2>
        
        {scripts.length === 0 ? (
          <p className="text-gray-400">No scripts found. (Did you run seed_data.py?)</p>
        ) : (
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-600 text-gray-300">
                <th className="p-3">Script ID</th>
                <th className="p-3">Student Name</th>
                <th className="p-3">Status</th>
                <th className="p-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {scripts.map((script) => (
                <tr key={script.id} className="border-b border-gray-700 hover:bg-gray-750">
                  <td className="p-3">{script.id}</td>
                  <td className="p-3">{script.student_name}</td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded text-sm font-semibold ${script.status === 'Published' ? 'bg-green-900 text-green-200' : 'bg-yellow-900 text-yellow-200'}`}>
                      {script.status}
                    </span>
                  </td>
                  <td className="p-3">
                    {script.status !== "Published" && (
                      <button 
                        onClick={() => handlePublish(script.id)} 
                        className="bg-blue-600 hover:bg-blue-700 px-4 py-1 rounded text-sm transition"
                      >
                        Publish
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}