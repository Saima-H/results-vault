"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { useParams } from "next/navigation";

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

export default function ResultPage() {
  const params = useParams();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchResult = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`http://127.0.0.1:8000/results/${params.id}`, {
        headers: { "Authorization": `Bearer ${session?.access_token}` }
      });

      if (!res.ok) {
        const errData = await res.json();
        setError(errData.detail || "Access Denied");
      } else {
        setData(await res.json());
      }
    };
    fetchResult();
  }, [params.id]);

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <h1 className="text-2xl font-bold mb-4">Result for Student ID: {params.id}</h1>
      {error ? (
        <div className="bg-red-900 p-4 rounded border border-red-500">
          <p className="font-bold text-red-200">Error:</p>
          <p>{error}</p>
        </div>
      ) : data ? (
        <div className="bg-gray-800 p-4 rounded">
          <p>Script ID: {data.script_id}</p>
          <p>Status: {data.status}</p>
        </div>
      ) : (
        <p>Loading...</p>
      )}
    </div>
  );
}