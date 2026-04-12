"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import {
  doc, getDoc, collection, addDoc, query, orderBy,
  onSnapshot, serverTimestamp, getDocs, where
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import type { Match, Job, Message } from "@/types";

export default function CandidateChat() {
  const { user } = useAuth();
  const router = useRouter();
  const params = useParams();
  const matchId = params.id as string;

  const [match, setMatch] = useState<Match | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    async function init() {
      try {
        const matchSnap = await getDoc(doc(db, "matches", matchId));
        if (!matchSnap.exists()) { router.replace("/candidate/matches"); return; }
        const m = { id: matchId, ...matchSnap.data() } as Match;
        setMatch(m);

        const jobSnap = await getDoc(doc(db, "jobs", m.jobId));
        const jobData = jobSnap.exists() ? ({ id: jobSnap.id, ...jobSnap.data() } as Job) : null;
        setJob(jobData);

        // Find or create conversation
        const convSnap = await getDocs(
          query(collection(db, "conversations"), where("matchId", "==", matchId))
        );
        let convId: string;
        if (convSnap.empty) {
          const newConv = await addDoc(collection(db, "conversations"), {
            matchId,
            candidateId: m.candidateId,
            recruiterId: jobData?.recruiterId ?? "",
            createdAt: serverTimestamp(),
          });
          convId = newConv.id;
        } else {
          convId = convSnap.docs[0].id;
        }
        setConversationId(convId);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [user, matchId, router]);

  // Real-time messages listener
  useEffect(() => {
    if (!conversationId) return;
    const unsub = onSnapshot(
      query(
        collection(db, "conversations", conversationId, "messages"),
        orderBy("createdAt", "asc")
      ),
      (snap) => {
        setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Message)));
      }
    );
    return unsub;
  }, [conversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async () => {
    if (!user || !conversationId || !text.trim() || sending) return;
    setSending(true);
    const body = text.trim();
    setText("");
    try {
      await addDoc(collection(db, "conversations", conversationId, "messages"), {
        senderId: user.uid,
        text: body,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      console.error(err);
      setText(body);
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-mesh flex items-center justify-center">
        <div className="w-8 h-8 rounded-full animate-spin"
          style={{ border: "2px solid rgba(99,102,241,0.2)", borderTopColor: "#6366F1" }} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-mesh flex flex-col" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-4 glass-strong"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
        <button
          onClick={() => router.push("/candidate/matches")}
          className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-white/5 transition-all"
          style={{ border: "1px solid rgba(255,255,255,0.08)" }}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M8.5 2L4 7l4.5 5" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold truncate" style={{ fontFamily: "Syne, sans-serif" }}>
            {job?.companyName ?? "Recruiter"}
          </p>
          <p className="text-xs truncate" style={{ color: "var(--text-muted)" }}>
            {job?.title}
          </p>
        </div>
        <div className="flex-shrink-0 px-2 py-0.5 rounded-full text-xs"
          style={{ background: "rgba(16,185,129,0.1)", color: "#10B981", border: "1px solid rgba(16,185,129,0.2)" }}>
          Connected
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {messages.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-center py-8"
          >
            <div className="w-12 h-12 rounded-2xl mx-auto mb-3 flex items-center justify-center"
              style={{ background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.15)" }}>
              <span className="text-lg">✦</span>
            </div>
            <p className="text-sm font-medium mb-1" style={{ fontFamily: "Syne, sans-serif" }}>Chat is open</p>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Send the first message to start the conversation.
            </p>
          </motion.div>
        )}

        {messages.map((msg, i) => {
          const isMe = msg.senderId === user?.uid;
          return (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.04, 0.3) }}
              className={`flex ${isMe ? "justify-end" : "justify-start"}`}
            >
              <div
                className="max-w-[75%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed"
                style={
                  isMe
                    ? { background: "linear-gradient(135deg, #6366F1, #8B5CF6)", color: "white", borderBottomRightRadius: "6px" }
                    : { background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)", color: "var(--text-primary)", borderBottomLeftRadius: "6px" }
                }
              >
                {msg.text}
              </div>
            </motion.div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-4 py-3" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
        <div className="flex items-end gap-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder="Send a message…"
            rows={1}
            className="input-hyers flex-1 px-4 py-3 rounded-2xl text-sm resize-none"
            style={{ maxHeight: "120px", overflowY: "auto" }}
          />
          <button
            onClick={send}
            disabled={!text.trim() || sending}
            className="w-11 h-11 rounded-2xl flex items-center justify-center transition-all disabled:opacity-40 hover:opacity-80"
            style={{
              background: text.trim() ? "linear-gradient(135deg, #6366F1, #8B5CF6)" : "rgba(255,255,255,0.06)",
              border: text.trim() ? "none" : "1px solid rgba(255,255,255,0.08)",
            }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M2 8L14 2L8 14L7 9L2 8Z" stroke="white" strokeWidth="1.5" strokeLinejoin="round" fill="none"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
