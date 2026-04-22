"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { BrowserProvider, Contract, type Eip1193Provider } from "ethers";
import {
  BadgeCheck,
  Ban,
  Blocks,
  Download,
  Mail,
  RefreshCcw,
  Search,
  ShieldCheck,
  Upload,
  Users,
  Wallet,
  LayoutDashboard,
  Menu,
  X,
  Sun,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  History,
  Activity,
  Layers,
  FileSignature
} from "lucide-react";
import { CONTRACT_ADDRESS, EXPECTED_CHAIN_ID } from "./contract-config";
import { EDU_VERIFY_CHAIN_ABI } from "./eduVerifyChainAbi";
import type {
  CertificateRecord,
  CertificateVerificationResult,
  SessionUser,
  WorkflowState,
} from "@/lib/types";

// === TYPES ===
type CertificateDetail = {
  certificate: CertificateRecord;
  history: Array<{
    id: string;
    fromState: WorkflowState | null;
    toState: WorkflowState;
    actorWallet: string;
    createdAt: string;
    reason: string;
  }>;
  auditLogs: Array<{
    id: string;
    action: string;
    actorWallet: string;
    createdAt: string;
  }>;
};

type Summary = {
  total: number;
  draft: number;
  pending: number;
  issued: number;
  revoked: number;
  expired: number;
};

type DraftForm = {
  studentName: string;
  studentId: string;
  studentEmail: string;
  studentWallet: string;
  courseName: string;
  institutionName: string;
  expirationTimestamp: string;
};

// === UTILS & COMPONENTS ===
const inputClassName =
  "w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-4 py-3 text-sm text-slate-900 dark:text-white outline-none transition placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-cyan-500 dark:focus:border-cyan-400/60 focus:bg-white dark:focus:bg-white/8";

const emptyDraft: DraftForm = {
  studentName: "",
  studentId: "",
  studentEmail: "",
  studentWallet: "",
  courseName: "",
  institutionName: "",
  expirationTimestamp: "",
};

function SectionCard({ title, description, children, className = "" }: { title: string; description: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-[2rem] border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950 p-6 shadow-xl shadow-slate-200/50 dark:shadow-black/40 ${className}`}>
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white">{title}</h2>
        <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">{description}</p>
      </div>
      {children}
    </section>
  );
}

function Field({ label, value, onChange, placeholder, type = "text" }: { label: string; value: string; onChange: (value: string) => void; placeholder: string; type?: string; }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">{label}</span>
      <input className={inputClassName} type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </label>
  );
}

function TextArea({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (value: string) => void; placeholder: string; }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">{label}</span>
      <textarea className={`${inputClassName} min-h-36 resize-y`} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </label>
  );
}

function statusBadge(label: string) {
  const styles: Record<string, string> = {
    draft: "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200",
    pending: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200",
    issued: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200",
    revoked: "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-200",
    expired: "bg-slate-200 text-slate-700 dark:bg-slate-500/20 dark:text-slate-200",
    pending_anchor: "bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-200",
    anchored: "bg-cyan-100 text-cyan-800 dark:bg-cyan-500/15 dark:text-cyan-200",
  };
  return <span className={`rounded-full px-3 py-1 text-xs font-semibold ${styles[label] ?? styles.draft}`}>{label}</span>;
}

function shortAddress(address: string) {
  return address ? `${address.slice(0, 6)}...${address.slice(-4)}` : "Not connected";
}

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) }, credentials: "include" });
  const data = (await response.json()) as T & { error?: string };
  if (!response.ok) throw new Error(data.error ?? "Request failed");
  return data;
}

// === MAIN APPLICATION ===
export default function Home() {
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [isPanelOpen, setIsPanelOpen] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("dashboard");

  const [account, setAccount] = useState("");
  const [status, setStatus] = useState("Ready");
  const [currentChainId, setCurrentChainId] = useState("");
  const [session, setSession] = useState<SessionUser | null>(null);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [summary, setSummary] = useState<Summary>({ total: 0, draft: 0, pending: 0, issued: 0, revoked: 0, expired: 0 });
  const [selectedCertificateId, setSelectedCertificateId] = useState("");
  const [detail, setDetail] = useState<CertificateDetail | null>(null);
  const [draftForm, setDraftForm] = useState<DraftForm>(emptyDraft);
  const [bulkPayload, setBulkPayload] = useState(JSON.stringify([{ studentName: "Alice Tan", studentId: "STU-1001", studentWallet: "0x0000000000000000000000000000000000000001", courseName: "Computer Science", institutionName: "EduVerify University" }], null, 2));
  const [verificationForm, setVerificationForm] = useState({ certificateId: "", certificateHash: "" });
  const [verification, setVerification] = useState<CertificateVerificationResult | null>(null);
  const [query, setQuery] = useState("");
  const [workflowFilter, setWorkflowFilter] = useState<WorkflowState | "">("");

  const canManage = useMemo(() => Boolean(session?.roles.includes("admin") || session?.roles.includes("issuer")), [session]);

  useEffect(() => {
    if (isDarkMode) document.documentElement.classList.add("dark");
    else document.documentElement.classList.remove("dark");
  }, [isDarkMode]);

  async function getProvider() {
    const ethereum = (window as Window & { ethereum?: Eip1193Provider }).ethereum;
    if (!ethereum) throw new Error("MetaMask is not installed");
    return new BrowserProvider(ethereum);
  }

  async function syncWallet() {
    const provider = await getProvider();
    const accounts = await provider.send("eth_requestAccounts", []);
    const nextAccount = String(accounts[0] ?? "");
    if (!nextAccount) throw new Error("MetaMask did not return an account");
    const network = await provider.getNetwork();
    setCurrentChainId(network.chainId.toString());
    setAccount(nextAccount.toLowerCase());
    return { provider, account: nextAccount.toLowerCase() };
  }

  async function connectWallet() {
    try { setStatus("Connecting MetaMask..."); await syncWallet(); setStatus("Wallet connected"); }
    catch (error) { setStatus(error instanceof Error ? error.message : "Could not connect wallet"); }
  }

  async function switchNetwork() {
    try {
      const ethereum = (window as Window & { ethereum?: { request: (args: { method: string; params?: unknown[] }) => Promise<unknown>; } }).ethereum;
      if (!ethereum) throw new Error("MetaMask is not installed");
      await ethereum.request({ method: "wallet_addEthereumChain", params: [{ chainId: "0x7a69", chainName: "Hardhat Local", rpcUrls: ["http://127.0.0.1:8545"], nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 } }] });
      const provider = await getProvider();
      const network = await provider.getNetwork();
      setCurrentChainId(network.chainId.toString());
      setStatus("Switched to the Hardhat local network");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not switch network"); }
  }

  async function authenticate() {
    try {
      setStatus("Requesting wallet authentication...");
      const { provider, account: wallet } = await syncWallet();
      if (currentChainId && currentChainId !== EXPECTED_CHAIN_ID.toString()) throw new Error(`Switch MetaMask to chain ${EXPECTED_CHAIN_ID.toString()} first`);
      const challenge = await apiRequest<{ message: string }>("/api/auth/challenge", { method: "POST", body: JSON.stringify({ wallet }) });
      const signer = await provider.getSigner();
      const signature = await signer.signMessage(challenge.message);
      const sessionResponse = await apiRequest<{ session: SessionUser }>("/api/auth/session", { method: "POST", body: JSON.stringify({ wallet, signature }) });
      setSession(sessionResponse.session);
      setStatus("Authenticated with secure signed session");
      await loadCertificates();
    } catch (error) { setStatus(error instanceof Error ? error.message : "Authentication failed"); }
  }

  async function logout() {
    await apiRequest("/api/auth/logout", { method: "POST", body: JSON.stringify({}) });
    setSession(null); setAccount(""); setCurrentChainId(""); setStatus("Signed out");
  }

  async function loadSession() {
    const data = await apiRequest<{ session: SessionUser | null }>("/api/auth/session", { method: "GET" });
    setSession(data.session); setAccount(data.session?.wallet ?? "");
  }

  async function loadCertificates(nextQuery = query, nextFilter = workflowFilter) {
    const params = new URLSearchParams();
    if (nextQuery) params.set("query", nextQuery);
    if (nextFilter) params.set("workflowState", nextFilter);
    const data = await apiRequest<{ certificates: CertificateRecord[]; summary: Summary }>(`/api/certificates${params.toString() ? `?${params.toString()}` : ""}`, { method: "GET" });
    setCertificates(data.certificates);
    setSummary(data.summary);
  }

  async function loadDetail(certificateId: string) {
    const data = await apiRequest<CertificateDetail>(`/api/certificates/${certificateId}`, { method: "GET" });
    setSelectedCertificateId(certificateId);
    setDetail(data);
    setIsPanelOpen(true);
  }

  async function createDraft() {
    try {
      setStatus("Creating certificate draft...");
      const data = await apiRequest<{ certificate: CertificateRecord }>("/api/certificates", { method: "POST", body: JSON.stringify({ ...draftForm }) });
      setDraftForm(emptyDraft);
      await loadCertificates();
      await loadDetail(data.certificate.certificateId);
      setStatus(`Draft created: ${data.certificate.certificateId}`);
      setActiveTab("dashboard");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not create draft"); }
  }

  async function createBulk() {
    try {
      setStatus("Creating bulk drafts...");
      const certificatesInput = JSON.parse(bulkPayload) as unknown;
      await apiRequest("/api/certificates/bulk", { method: "POST", body: JSON.stringify({ certificates: certificatesInput }) });
      await loadCertificates();
      setStatus("Bulk draft generation completed");
      setActiveTab("dashboard");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not process bulk draft input"); }
  }

  async function patchCertificate(certificateId: string, payload: { targetState: WorkflowState; reason?: string; issuerWallet?: string; blockchainTxHash?: string; }) {
    const data = await apiRequest<{ certificate: CertificateRecord }>(`/api/certificates/${certificateId}`, { method: "PATCH", body: JSON.stringify(payload) });
    await loadCertificates();
    await loadDetail(certificateId);
    return data.certificate;
  }

  async function submitForApproval(certificateId: string) {
    try { setStatus(`Submitting ${certificateId}...`); await patchCertificate(certificateId, { targetState: "pending" }); setStatus(`Moved ${certificateId} to pending`); }
    catch (error) { setStatus(error instanceof Error ? error.message : "Could not update state"); }
  }

  async function issueAndAnchor(certificate: CertificateRecord) {
    try {
      setStatus(`Issuing ${certificate.certificateId}...`);
      const { provider, account: wallet } = await syncWallet();
      if (currentChainId && currentChainId !== EXPECTED_CHAIN_ID.toString()) throw new Error(`Switch MetaMask to chain ${EXPECTED_CHAIN_ID.toString()} first`);
      const prepared = certificate.workflowState === "issued" ? certificate : await patchCertificate(certificate.certificateId, { targetState: "issued", issuerWallet: wallet });
      const signer = await provider.getSigner();
      const contract = new Contract(CONTRACT_ADDRESS, EDU_VERIFY_CHAIN_ABI, signer);
      const tx = await contract.recordCertificate(prepared.certificateId, prepared.certificateHash, prepared.studentWallet);
      await tx.wait();
      await patchCertificate(prepared.certificateId, { targetState: "issued", issuerWallet: wallet, blockchainTxHash: tx.hash });
      setStatus(`Issued and anchored ${prepared.certificateId}`);
    } catch (error) { setStatus(error instanceof Error ? error.message : "Issuance failed"); }
  }

  async function revokeAndAnchor(certificate: CertificateRecord) {
    try {
      setStatus(`Revoking ${certificate.certificateId}...`);
      const { provider } = await syncWallet();
      const revoked = await patchCertificate(certificate.certificateId, { targetState: "revoked", reason: "Revoked by authorized issuer" });
      const signer = await provider.getSigner();
      const contract = new Contract(CONTRACT_ADDRESS, EDU_VERIFY_CHAIN_ABI, signer);
      const tx = await contract.revokeCertificate(revoked.certificateId);
      await tx.wait();
      await patchCertificate(revoked.certificateId, { targetState: "revoked", blockchainTxHash: tx.hash });
      setStatus(`Revoked ${revoked.certificateId}`);
    } catch (error) { setStatus(error instanceof Error ? error.message : "Revocation failed"); }
  }

  async function expireAndAnchor(certificate: CertificateRecord) {
    try {
      setStatus(`Expiring ${certificate.certificateId}...`);
      const { provider } = await syncWallet();
      const expired = await patchCertificate(certificate.certificateId, { targetState: "expired" });
      const signer = await provider.getSigner();
      const contract = new Contract(CONTRACT_ADDRESS, EDU_VERIFY_CHAIN_ABI, signer);
      const tx = await contract.expireCertificate(expired.certificateId);
      await tx.wait();
      await patchCertificate(expired.certificateId, { targetState: "expired", blockchainTxHash: tx.hash });
      setStatus(`Expired ${expired.certificateId}`);
    } catch (error) { setStatus(error instanceof Error ? error.message : "Expiration failed"); }
  }

  async function runVerification() {
    try {
      setStatus("Checking Convex hash and on-chain status...");
      const result = await apiRequest<{ verification: CertificateVerificationResult }>(`/api/certificates/${verificationForm.certificateId}/verify`, { method: "POST", body: JSON.stringify({ certificateHash: verificationForm.certificateHash }) });
      setVerification(result.verification);
      await loadDetail(verificationForm.certificateId);
      setStatus("Verification completed");
    } catch (error) { setVerification(null); setStatus(error instanceof Error ? error.message : "Verification failed"); }
  }

  useEffect(() => {
    void (async () => {
      try { await Promise.all([loadSession(), loadCertificates()]); }
      catch (error) { setStatus(error instanceof Error ? error.message : "Could not initialize dashboard"); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const navItems = [
    { id: "dashboard", icon: LayoutDashboard, label: "Dashboard" },
    { id: "authoring", icon: FileSignature, label: "Authoring" },
    { id: "bulk", icon: Layers, label: "Bulk Gen" },
    { id: "verification", icon: Search, label: "Verification" },
  ];

  return (
    <div className={`flex min-h-screen ${isDarkMode ? "bg-slate-950 text-white" : "bg-slate-50 text-slate-900"} transition-colors duration-300`}>
      {/* LEFT SIDEBAR */}
      <aside className={`fixed inset-y-0 z-50 flex w-64 flex-col border-r border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950 transition-transform ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>
        <div className="flex h-16 items-center justify-between px-6 border-b border-slate-200 dark:border-white/10">
          <div className="flex items-center gap-2 font-bold tracking-tight text-cyan-600 dark:text-cyan-400">
            <ShieldCheck className="h-6 w-6" />
            <span className="text-xl">EduVerify</span>
          </div>
          <button onClick={() => setIsMobileMenuOpen(false)} className="lg:hidden text-slate-500 hover:text-slate-900 dark:hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex-1 space-y-1 p-4">
          <p className="px-2 mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Main Menu</p>
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button key={item.id} onClick={() => { setActiveTab(item.id); setIsMobileMenuOpen(false); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? "bg-cyan-50 dark:bg-cyan-500/10 text-cyan-700 dark:text-cyan-300" : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5"}`}>
                <item.icon className={`h-5 w-5 ${isActive ? "text-cyan-600 dark:text-cyan-400" : ""}`} />
                {item.label}
              </button>
            );
          })}
        </nav>
        <div className="border-t border-slate-200 dark:border-white/10 p-4 space-y-3">
          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 p-3 text-xs">
            <p className="font-semibold text-slate-700 dark:text-slate-200 text-center uppercase tracking-wider">Status Console</p>
            <p className="mt-2 text-slate-500 dark:text-slate-400 truncate">{status}</p>
          </div>
        </div>
      </aside>

      {/* MAIN WORKSPACE */}
      <main className={`flex-1 flex flex-col transition-all duration-300 ease-in-out lg:pl-64 ${isPanelOpen ? "mr-0 xl:mr-[400px]" : ""}`}>
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 dark:border-white/10 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md px-4 sm:px-8">
          <div className="flex items-center gap-4">
            <button onClick={() => setIsMobileMenuOpen(true)} className="lg:hidden text-slate-500 hover:text-slate-900 dark:hover:text-white">
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              {activeTab === "dashboard" && "Certificate Dashboard"}
              {activeTab === "authoring" && "Authoring Studio"}
              {activeTab === "bulk" && "Bulk Operations"}
              {activeTab === "verification" && "Verification Portal"}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 mr-2 rounded-full border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 transition text-slate-500 dark:text-slate-400">
              {isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {!account ? (
              <button onClick={connectWallet} className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-cyan-500">
                <Wallet className="h-4 w-4" /> Connect
              </button>
            ) : !session ? (
              <>
                <button onClick={switchNetwork} className="hidden sm:inline-flex rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-300 transition hover:bg-slate-100 dark:hover:bg-white/10">
                  Switch Net
                </button>
                <button onClick={authenticate} className="inline-flex items-center gap-2 rounded-xl border border-cyan-200 dark:border-cyan-400/25 bg-cyan-50 dark:bg-cyan-400/10 px-4 py-2 text-sm font-semibold text-cyan-700 dark:text-cyan-300 transition hover:bg-cyan-100 dark:hover:bg-cyan-400/20">
                  <ShieldCheck className="h-4 w-4" /> Sign In
                </button>
              </>
            ) : (
              <button onClick={logout} className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-300 transition hover:bg-slate-100 dark:hover:bg-white/10">
                Sign Out
              </button>
            )}
            <button onClick={() => setIsPanelOpen(!isPanelOpen)} className="hidden xl:flex p-2 ml-2 rounded-full border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 transition text-slate-500 dark:text-slate-400">
              {isPanelOpen ? <PanelRightClose className="h-5 w-5" /> : <PanelRightOpen className="h-5 w-5" />}
            </button>
          </div>
        </header>

        <div className="flex-1 p-4 sm:p-8 space-y-8">
          {activeTab === "dashboard" && (
            <>
              {/* STATS ROW */}
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
                {[["Total", summary.total], ["Draft", summary.draft], ["Pending", summary.pending], ["Issued", summary.issued], ["Revoked", summary.revoked], ["Expired", summary.expired]].map(([label, value]) => (
                  <div key={label} className="rounded-[1.5rem] border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 p-5 shadow-sm">
                    <p className="text-xs uppercase tracking-widest text-slate-500 dark:text-slate-400">{label}</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{value}</p>
                  </div>
                ))}
              </div>

              {/* LIST */}
              <SectionCard title="Certificate Directory" description="Manage lifecycle transitions and anchor records seamlessly.">
                <div className="mb-6 grid gap-4 md:grid-cols-[1fr_180px_auto]">
                  <Field label="Search Directory" value={query} onChange={setQuery} placeholder="Search ID, student, course" />
                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">Workflow State</span>
                    <select className={inputClassName} value={workflowFilter} onChange={(e) => setWorkflowFilter(e.target.value as WorkflowState | "")}>
                      <option value="">All states</option>
                      {["draft", "pending", "issued", "revoked", "expired"].map((state) => (
                        <option key={state} value={state}>{state}</option>
                      ))}
                    </select>
                  </label>
                  <button onClick={() => void loadCertificates(query, workflowFilter)} className="mt-7 inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-5 py-3 text-sm font-semibold transition hover:bg-slate-100 dark:hover:bg-white/10">
                    <RefreshCcw className="h-4 w-4" /> Refresh
                  </button>
                </div>
                <div className="space-y-4">
                  {certificates.map((cert) => (
                    <div key={cert.certificateId} onClick={() => loadDetail(cert.certificateId)} className={`cursor-pointer rounded-2xl border transition-all p-5 hover:shadow-md ${selectedCertificateId === cert.certificateId ? "border-cyan-400 shadow-cyan-900/20 bg-cyan-50/50 dark:bg-cyan-950/20" : "border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 hover:border-slate-300 dark:hover:border-white/20"}`}>
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <p className="text-lg font-bold text-slate-900 dark:text-white">{cert.certificateId}</p>
                          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{cert.studentName} • {cert.courseName}</p>
                        </div>
                        <div className="flex gap-2">
                          {statusBadge(cert.workflowState)}
                          {statusBadge(cert.blockchainStatus)}
                        </div>
                      </div>
                    </div>
                  ))}
                  {certificates.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/10 py-12 text-center text-slate-500 dark:text-slate-400">
                      No certificates match your criteria.
                    </div>
                  )}
                </div>
              </SectionCard>
            </>
          )}

          {activeTab === "authoring" && (
            <div className="grid gap-8 xl:grid-cols-2">
              <SectionCard title="Certificate Authoring" description="Create draft certificates with server-side validation.">
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Student Name" value={draftForm.studentName} onChange={(val) => setDraftForm(c => ({ ...c, studentName: val }))} placeholder="Alice Tan" />
                  <Field label="Student ID" value={draftForm.studentId} onChange={(val) => setDraftForm(c => ({ ...c, studentId: val }))} placeholder="STU-1001" />
                  <Field label="Student Wallet" value={draftForm.studentWallet} onChange={(val) => setDraftForm(c => ({ ...c, studentWallet: val }))} placeholder="0x..." />
                  <Field label="Course Name" value={draftForm.courseName} onChange={(val) => setDraftForm(c => ({ ...c, courseName: val }))} placeholder="Computer Science" />
                  <Field label="Institution Name" value={draftForm.institutionName} onChange={(val) => setDraftForm(c => ({ ...c, institutionName: val }))} placeholder="EduVerify University" />
                  <Field label="Expiration" value={draftForm.expirationTimestamp} onChange={(val) => setDraftForm(c => ({ ...c, expirationTimestamp: val }))} placeholder="DD-MM-YYYY (optional)" />
                </div>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button onClick={createDraft} disabled={!canManage} className="inline-flex items-center gap-2 rounded-2xl bg-cyan-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed">
                    <BadgeCheck className="h-4 w-4" /> Create Draft
                  </button>
                  <button onClick={() => setDraftForm(emptyDraft)} className="rounded-2xl border border-slate-200 dark:border-white/10 px-5 py-3 text-sm font-semibold transition hover:bg-slate-100 dark:hover:bg-white/10">Reset</button>
                </div>
              </SectionCard>
              <SectionCard title="Live Preview" description="Real-time validation of drafting payload.">
                <div className="rounded-2xl border border-cyan-200 dark:border-cyan-800 bg-cyan-50 dark:bg-cyan-950/30 p-6 space-y-3 text-sm text-slate-700 dark:text-slate-300">
                  <p><span className="font-semibold text-slate-900 dark:text-white">Student:</span> {draftForm.studentName || "Preview student"}</p>
                  <p><span className="font-semibold text-slate-900 dark:text-white">Student ID:</span> {draftForm.studentId || "Preview ID"}</p>
                  <p><span className="font-semibold text-slate-900 dark:text-white">Course:</span> {draftForm.courseName || "Preview course"}</p>
                  <p><span className="font-semibold text-slate-900 dark:text-white">Institution:</span> {draftForm.institutionName || "Preview institution"}</p>
                </div>
              </SectionCard>
            </div>
          )}

          {activeTab === "bulk" && (
            <SectionCard title="Bulk Generation" description="Paste a JSON array of certificate payloads for transactional bulk draft creation.">
              <TextArea label="Payload JSON Array" value={bulkPayload} onChange={setBulkPayload} placeholder='[{"studentName":"Alice Tan"...}]' />
              <button onClick={createBulk} disabled={!canManage} className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50">
                <Upload className="h-4 w-4" /> Execute Bulk Operation
              </button>
            </SectionCard>
          )}

          {activeTab === "verification" && (
            <SectionCard title="Verification Portal" description="Cryptographically verify hashes against the local DB and the smart contract registry.">
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Target Certificate ID" value={verificationForm.certificateId} onChange={(val) => setVerificationForm(c => ({ ...c, certificateId: val }))} placeholder="CERT-YYYY-0000" />
                <Field label="SHA-256 Digest" value={verificationForm.certificateHash} onChange={(val) => setVerificationForm(c => ({ ...c, certificateHash: val }))} placeholder="64-character hash string" />
              </div>
              <button onClick={runVerification} className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet-500">
                <Search className="h-4 w-4" /> Authenticate Signature
              </button>
              {verification && (
                <div className="mt-8 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 p-6 space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">{verification.message}</h3>
                    {statusBadge(verification.isValid ? "issued" : "revoked")}
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3 text-sm text-slate-600 dark:text-slate-300">
                    <p><span className="font-semibold text-slate-900 dark:text-white">DB Match:</span> {String(verification.dbHashMatches)}</p>
                    <p><span className="font-semibold text-slate-900 dark:text-white">Chain Match:</span> {String(verification.onChainHashMatches)}</p>
                  </div>
                </div>
              )}
            </SectionCard>
          )}
        </div>
      </main>

      {/* RIGHT INSPECTOR PANEL */}
      <aside className={`fixed right-0 top-16 bottom-0 z-40 w-[400px] border-l border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 shadow-2xl transition-transform duration-300 ease-in-out ${isPanelOpen ? "translate-x-0" : "translate-x-full"} overflow-y-auto`}>
        {detail ? (
          <div className="flex flex-col h-full">
            <div className="sticky top-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-white/10 p-5 z-10 flex justify-between items-center">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Inspector</p>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-1">{detail.certificate.certificateId}</h3>
              </div>
              <button onClick={() => { setSelectedCertificateId(""); setDetail(null); }} className="text-slate-400 hover:text-slate-800 dark:hover:text-white transition">
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="p-5 space-y-8">
              {/* Snapshot */}
              <div className="space-y-4">
                <div className="flex gap-2">
                  {statusBadge(detail.certificate.workflowState)}
                  {statusBadge(detail.certificate.blockchainStatus)}
                </div>
                <div className="grid gap-3 text-sm text-slate-600 dark:text-slate-300">
                  <p><span className="font-semibold text-slate-900 dark:text-white">Student:</span> {detail.certificate.studentName}</p>
                  <p><span className="font-semibold text-slate-900 dark:text-white">Course:</span> {detail.certificate.courseName}</p>
                  <p><span className="font-semibold text-slate-900 dark:text-white">Institution:</span> {detail.certificate.institutionName}</p>
                </div>
              </div>

              {/* Actions Matrix */}
              <div className="bg-slate-50 dark:bg-white/5 rounded-2xl p-4 border border-slate-100 dark:border-white/5 flex flex-col gap-3">
                <p className="text-xs font-bold uppercase text-slate-500">Lifecycle Actions</p>
                {detail.certificate.workflowState === "draft" && (
                  <button onClick={() => void submitForApproval(detail.certificate.certificateId)} disabled={!canManage} className="w-full justify-center inline-flex items-center gap-2 rounded-xl bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-200 px-4 py-2 text-sm font-semibold hover:bg-amber-200 dark:hover:bg-amber-500/30 transition disabled:opacity-50">
                    <Upload className="h-4 w-4" /> Submit For Review
                  </button>
                )}
                {(detail.certificate.workflowState === "draft" || detail.certificate.workflowState === "pending") && (
                  <button onClick={() => void issueAndAnchor(detail.certificate)} disabled={!canManage} className="w-full justify-center inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-cyan-500 disabled:opacity-50">
                    <Blocks className="h-4 w-4" /> Issue & Anchor on Contract
                  </button>
                )}
                {detail.certificate.workflowState === "issued" && (
                  <>
                    <button onClick={() => void revokeAndAnchor(detail.certificate)} disabled={!canManage} className="w-full justify-center inline-flex items-center gap-2 rounded-xl bg-red-100 dark:bg-red-500/20 text-red-800 dark:text-red-200 px-4 py-2 text-sm font-semibold hover:bg-red-200 dark:hover:bg-red-500/30 transition disabled:opacity-50">
                      <Ban className="h-4 w-4" /> Revoke Verification
                    </button>
                    <button onClick={() => void expireAndAnchor(detail.certificate)} disabled={!canManage} className="w-full justify-center inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-white/20 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-white transition hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-50">
                      <BadgeCheck className="h-4 w-4" /> Expire Time-Lock
                    </button>
                    <a href={`/api/certificates/${detail.certificate.certificateId}?format=pdf`} className="w-full justify-center inline-flex items-center gap-2 rounded-xl bg-slate-800 dark:bg-white text-white dark:text-slate-900 px-4 py-2 text-sm font-semibold transition hover:bg-slate-700 dark:hover:bg-slate-200">
                      <Download className="h-4 w-4" /> Export High-Res PDF
                    </a>
                  </>
                )}
              </div>

              {/* Advanced Crypto Block */}
              <div>
                <p className="text-xs font-bold uppercase text-slate-500 mb-3">Blockchain Manifest</p>
                <div className="space-y-2 text-xs font-mono text-slate-500 dark:text-slate-400 break-all bg-slate-100 dark:bg-black/20 p-3 rounded-lg">
                  <p><strong className="font-sans text-slate-700 dark:text-slate-300 block">Digested Hash:</strong> {detail.certificate.certificateHash ?? "Awaiting issuance..."}</p>
                  <p><strong className="font-sans text-slate-700 dark:text-slate-300 block mt-2">Tx Node:</strong> {detail.certificate.blockchainTxHash || "No tx payload"}</p>
                </div>
              </div>

              {/* Feed */}
              <div>
                <p className="text-xs font-bold uppercase text-slate-500 mb-4 flex items-center gap-2"><History className="h-4 w-4"/> Event Ledger</p>
                <div className="relative pl-4 space-y-6 before:absolute before:inset-y-0 before:left-1.5 before:w-px before:bg-slate-200 dark:before:bg-white/10">
                  {detail.history.map((h) => (
                    <div key={h.id} className="relative text-sm">
                      <div className="absolute -left-5 top-1 h-3 w-3 rounded-full bg-cyan-500 ring-4 ring-white dark:ring-slate-900" />
                      <p className="font-semibold text-slate-900 dark:text-white">{h.fromState || "New"} &rarr; {h.toState}</p>
                      <p className="text-xs text-slate-500 mt-1">{shortAddress(h.actorWallet)} • {new Date(h.createdAt).toLocaleString(undefined, {dateStyle: "short", timeStyle: "short"})}</p>
                    </div>
                  ))}
                  {detail.auditLogs.slice(0, 3).map((a) => (
                    <div key={a.id} className="relative text-sm pt-2">
                       <div className="absolute -left-5 top-3 h-2 w-2 rounded-full bg-slate-400 ring-4 ring-white dark:ring-slate-900" />
                       <p className="text-slate-700 dark:text-slate-300">Audited: {a.action}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-8 flex flex-col items-center justify-center h-full text-center text-slate-500 dark:text-slate-400">
            <Activity className="h-12 w-12 mb-4 opacity-20" />
            <p className="text-lg font-medium text-slate-700 dark:text-slate-300">System Inspector</p>
            <p className="text-sm mt-2 max-w-[250px]">Select any certificate from the dashboard to securely inspect its audit trail and cryptographic lifecycle.</p>
            <div className="mt-8 grid gap-4 w-full">
              <div className="rounded-xl border border-slate-200 dark:border-white/10 p-4 text-left">
                <p className="text-xs font-bold uppercase">Chain ID</p>
                <p className="mt-1 font-mono text-slate-900 dark:text-white">{currentChainId || EXPECTED_CHAIN_ID}</p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-white/10 p-4 text-left">
                <p className="text-xs font-bold uppercase">Contract Node</p>
                <p className="mt-1 font-mono text-xs text-slate-900 dark:text-white truncate">{CONTRACT_ADDRESS}</p>
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* MOBILE OVERLAY */}
      {isPanelOpen && detail && <div className="fixed inset-0 z-30 bg-slate-900/50 xl:hidden backdrop-blur-sm" onClick={() => setIsPanelOpen(false)} />}
      {isMobileMenuOpen && <div className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden backdrop-blur-sm" onClick={() => setIsMobileMenuOpen(false)} />}
    </div>
  );
}
