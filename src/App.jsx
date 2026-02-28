import React, { useState, useEffect, useRef, useMemo, createContext, useContext, useCallback } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, Link } from 'react-router-dom';
import { Stage, Layer, Text, Image as KonvaImage, Transformer, Rect } from 'react-konva';
import axios from 'axios';
import {
  Type, Image as ImageIcon, Settings, Trash2,
  ShoppingBag, Truck, LayoutDashboard, MessageCircle,
  ArrowRight, ShieldCheck, CheckCircle, Plus, Minus,
  ArrowUp, ArrowDown, Download, MousePointer2, AlertTriangle, X,
  RotateCcw, RotateCw, Eye, EyeOff, ChevronDown, ZoomIn, ZoomOut,
  Layers, Sparkles, Search, Filter, RefreshCw, FileText, Printer,
  Star, Camera, Grid, List, Package, TrendingUp, Clock, Users,
  ChevronRight, ExternalLink, SlidersHorizontal, Copy, Bookmark,
  PenTool, Palette, Layout, Zap, Send, Hash
} from 'lucide-react';

const API_URL = 'http://localhost:5000/api';

const formatRs = (amount) =>
  `Rs. ${Number(amount || 0).toLocaleString('en-LK', { minimumFractionDigits: 2 })}`;

const handleApiError = (error, defaultMsg = 'Something went wrong') => {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.message) return error.message;
  return defaultMsg;
};

class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { hasError: false, error: null }; }
  static getDerivedStateFromError(error) { return { hasError: true, error }; }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-white flex items-center justify-center p-6 font-sans text-gray-900">
          <div className="bg-white p-10 rounded-2xl border border-gray-200 max-w-md w-full text-center shadow-xl">
            <AlertTriangle size={40} className="text-red-400 mx-auto mb-5" />
            <h1 className="text-xl font-bold mb-2 tracking-tight">Rendering Error</h1>
            <p className="text-sm text-gray-400 mb-8">{this.state.error?.message || 'An unexpected error occurred.'}</p>
            <button
              onClick={() => { localStorage.removeItem('cenzi_current_order'); window.location.href = '/design'; }}
              className="w-full bg-gray-900 text-white py-3 rounded-lg font-semibold text-sm hover:bg-gray-800 transition-colors"
            >
              Clear Session & Restart
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const DEFAULT_SETTINGS = {
  basePrices: { budget: 1500, corporate: 2500, premium: 3500 },
  printFees: { front: 800, back: 800, left: 400, right: 400 },
  rushFee: 1500, deliveryFee: 500,
  whatsappNumber: '94741336159',
  bankDetails: 'Bank: Commercial Bank\nAccount: 0987654321\nName: CENZI Prints',
  discountTiers: [{ minQty: 15, discountPercent: 5 }, { minQty: 50, discountPercent: 10 }]
};

const SHIRT_COLORS = [
  { name: 'Pure White',    hex: '#ffffff', stroke: '#d1d5db' },
  { name: 'Onyx Black',   hex: '#111827', stroke: '#000000' },
  { name: 'Navy Blue',    hex: '#1e3a8a', stroke: '#172554' },
  { name: 'Heather Gray', hex: '#9ca3af', stroke: '#6b7280' },
  { name: 'Forest Green', hex: '#166534', stroke: '#14532d' },
  { name: 'Burgundy',     hex: '#7f1d1d', stroke: '#6b0000' },
];

const SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'];
const FONTS = ['Georgia', 'Palatino', 'Garamond', 'Courier New', 'Trebuchet MS', 'Impact', 'Tahoma', 'Arial Black', 'Verdana'];
const TEXT_COLORS = ['#000000', '#ffffff', '#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#ec4899', '#06b6d4', '#f97316'];

const PRINT_AREAS = {
  front: { width: 220, height: 300, label: 'Front' },
  back:  { width: 220, height: 300, label: 'Back' },
  left:  { width: 120, height: 200, label: 'Left Sleeve' },
  right: { width: 120, height: 200, label: 'Right Sleeve' },
};

// Text suggestion presets
const TEXT_SUGGESTIONS = [
  'EST. 2024', 'ORIGINALS', 'LIMITED EDITION', 'MADE WITH LOVE',
  'NO LIMITS', 'GOOD VIBES', 'PREMIUM QUALITY', 'HANDCRAFTED',
  'SINCE DAY ONE', 'AUTHENTIC', 'NEVER STOP', 'CENZI CREW',
];

// Gallery items - curated design inspirations
const GALLERY_ITEMS = [
  { id: 1, title: 'Minimalist Logo Tee', category: 'Corporate', color: '#111827', accent: '#6366f1', description: 'Clean front logo placement with subtle back text.' },
  { id: 2, title: 'Bold Typography Front', category: 'Street', color: '#1e3a8a', accent: '#fbbf24', description: 'Impact font centered large print.' },
  { id: 3, title: 'Sports Team Jersey', category: 'Sports', color: '#166534', accent: '#ffffff', description: 'Name and number with team logo.' },
  { id: 4, title: 'Full-Color Art Print', category: 'Creative', color: '#7f1d1d', accent: '#f97316', description: 'High-res image with sleeve accent.' },
  { id: 5, title: 'Event Staff Uniform', category: 'Events', color: '#0f172a', accent: '#34d399', description: 'Role text back, logo front, sleeve ID.' },
  { id: 6, title: 'School House Tee', category: 'Education', color: '#ffffff', accent: '#1e3a8a', description: 'School crest front, house name back.' },
  { id: 7, title: 'Retro Band Merch', category: 'Music', color: '#1c1c1c', accent: '#ef4444', description: 'Vintage-style front print with tour dates back.' },
  { id: 8, title: 'Corporate Polo Style', category: 'Corporate', color: '#9ca3af', accent: '#1e3a8a', description: 'Left chest logo with department text.' },
];

const SettingsContext = createContext(DEFAULT_SETTINGS);

const AppProvider = ({ children }) => {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const fetchSettings = async () => {
    try {
      const res = await axios.get(`${API_URL}/settings`);
      if (res.data?.basePrices) setSettings(res.data);
    } catch { /* use defaults */ }
  };
  useEffect(() => { fetchSettings(); }, []);
  return <SettingsContext.Provider value={{ settings, fetchSettings }}>{children}</SettingsContext.Provider>;
};

// ─────────────────────────────────────────────────────────────
// GLOBAL STYLES
// ─────────────────────────────────────────────────────────────
const GlobalStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,300&display=swap');

    *, *::before, *::after { box-sizing: border-box; }

    :root {
      --bg: #080808;
      --surface: #0d0d0d;
      --surface-2: #111111;
      --border: rgba(255,255,255,0.07);
      --border-hover: rgba(255,255,255,0.16);
      --text: #ffffff;
      --text-muted: rgba(255,255,255,0.4);
      --text-dim: rgba(255,255,255,0.2);
      --accent: #6366f1;
      --accent-glow: rgba(99,102,241,0.2);
      --emerald: #34d399;
      --amber: #fbbf24;
    }

    .editor-root {
      --ed-bg: #f8f8f7;
      --ed-surface: #ffffff;
      --ed-surface-2: #f3f3f1;
      --ed-border: #e8e7e4;
      --ed-border-hover: #c9c8c4;
      --ed-text: #1a1917;
      --ed-text-muted: #6b6a67;
      --ed-text-dim: #a8a7a3;
      --ed-accent: #5b5bd6;
      --ed-accent-bg: #f0f0fd;
    }

    .display { font-family: 'Bebas Neue', sans-serif; letter-spacing: 0.03em; }
    .body { font-family: 'DM Sans', sans-serif; }

    ::-webkit-scrollbar { width: 3px; height: 3px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.1); border-radius: 10px; }
    ::-webkit-scrollbar-thumb:hover { background: rgba(0,0,0,0.18); }

    ::selection { background: rgba(91,91,214,0.18); color: #1a1917; }
    *:focus-visible { outline: 2px solid rgba(91,91,214,0.45); outline-offset: 2px; border-radius: 4px; }
    button, a, input, select, textarea { transition-timing-function: cubic-bezier(0.16, 1, 0.3, 1); }

    @keyframes fadeUp {
      from { opacity: 0; transform: translateY(40px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes ticker {
      from { transform: translateX(0); }
      to   { transform: translateX(-50%); }
    }
    @keyframes shimmer {
      0%   { background-position: -200% center; }
      100% { background-position: 200% center; }
    }
    @keyframes pulse-ring {
      0%   { transform: scale(1); opacity: 0.6; }
      100% { transform: scale(1.6); opacity: 0; }
    }
    @keyframes float {
      0%, 100% { transform: translateY(0px); }
      50%       { transform: translateY(-8px); }
    }
    @keyframes slideUp {
      from { opacity: 0; transform: translateY(12px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    @keyframes spin { to { transform: rotate(360deg); } }

    .fade-up   { animation: fadeUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    .fade-in   { animation: fadeIn 0.6s ease forwards; }
    .delay-1   { animation-delay: 0.05s; opacity: 0; }
    .delay-2   { animation-delay: 0.2s;  opacity: 0; }
    .delay-3   { animation-delay: 0.38s; opacity: 0; }
    .delay-4   { animation-delay: 0.55s; opacity: 0; }

    .ticker-inner {
      display: flex;
      animation: ticker 26s linear infinite;
      white-space: nowrap;
    }

    .grain::after {
      content: '';
      position: fixed; inset: 0;
      background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.028'/%3E%3C/svg%3E");
      pointer-events: none; z-index: 9999;
    }

    .shimmer-text {
      background: linear-gradient(90deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,1) 40%, rgba(255,255,255,0.5) 80%);
      background-size: 200% auto;
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      animation: shimmer 4s linear infinite;
    }

    .card-lift {
      transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.25s ease, box-shadow 0.35s ease;
    }
    .card-lift:hover {
      transform: translateY(-5px);
      border-color: rgba(255,255,255,0.18) !important;
      box-shadow: 0 24px 48px rgba(0,0,0,0.4);
    }

    .btn-press:active { transform: scale(0.97); }
    .panel-scroll { scrollbar-width: thin; scrollbar-color: rgba(0,0,0,0.08) transparent; }

    .ed-field {
      width: 100%;
      background: #ffffff;
      border: 1px solid var(--ed-border);
      border-radius: 10px;
      padding: 10px 14px;
      color: var(--ed-text);
      font-size: 13px;
      font-family: 'DM Sans', sans-serif;
      outline: none;
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }
    .ed-field::placeholder { color: var(--ed-text-dim); }
    .ed-field:focus {
      border-color: var(--ed-accent);
      box-shadow: 0 0 0 3px rgba(91,91,214,0.1);
    }

    .field {
      width: 100%;
      background: rgba(255,255,255,0.03);
      border: 1px solid rgba(255,255,255,0.09);
      border-radius: 12px;
      padding: 11px 16px;
      color: var(--text);
      font-size: 14px;
      font-family: 'DM Sans', sans-serif;
      outline: none;
      transition: border-color 0.2s ease, background 0.2s ease;
    }
    .field::placeholder { color: var(--text-dim); }
    .field:focus {
      border-color: var(--border-hover);
      background: rgba(255,255,255,0.04);
    }

    .ed-range {
      -webkit-appearance: none;
      width: 100%; height: 3px;
      background: var(--ed-border);
      border-radius: 4px; outline: none; cursor: pointer;
    }
    .ed-range::-webkit-slider-thumb {
      -webkit-appearance: none;
      width: 14px; height: 14px;
      background: var(--ed-accent);
      border-radius: 50%;
      box-shadow: 0 0 0 3px rgba(91,91,214,0.15);
      transition: transform 0.15s ease, box-shadow 0.15s ease;
    }
    .ed-range::-webkit-slider-thumb:hover {
      transform: scale(1.2);
      box-shadow: 0 0 0 5px rgba(91,91,214,0.12);
    }

    input[type="range"] {
      -webkit-appearance: none;
      width: 100%; height: 4px;
      background: rgba(255,255,255,0.1);
      border-radius: 4px; outline: none; cursor: pointer;
    }
    input[type="range"]::-webkit-slider-thumb {
      -webkit-appearance: none;
      width: 14px; height: 14px;
      background: white; border-radius: 50%;
      box-shadow: 0 0 0 3px rgba(255,255,255,0.12);
      transition: transform 0.15s ease;
    }

    .float-anim { animation: float 6s ease-in-out infinite; }
    .slide-up { animation: slideUp 0.25s cubic-bezier(0.16,1,0.3,1) forwards; }
    .spin-anim { animation: spin 1s linear infinite; }

    /* Gallery card */
    .gallery-card {
      position: relative; overflow: hidden; border-radius: 20px;
      cursor: pointer; transition: all 0.35s cubic-bezier(0.16,1,0.3,1);
      border: 1px solid rgba(255,255,255,0.07);
    }
    .gallery-card:hover { transform: translateY(-6px); border-color: rgba(255,255,255,0.2); box-shadow: 0 32px 64px rgba(0,0,0,0.5); }
    .gallery-card .overlay {
      position: absolute; inset: 0; background: linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.1) 60%);
      transition: opacity 0.3s ease;
    }
    .gallery-card:hover .overlay { opacity: 0.95; }
    .gallery-card .info { position: absolute; bottom: 0; left: 0; right: 0; padding: 20px; transform: translateY(8px); transition: transform 0.3s ease; }
    .gallery-card:hover .info { transform: translateY(0); }

    /* Toast */
    .toast {
      position: fixed; bottom: 24px; right: 24px; z-index: 9999;
      background: #1a1917; color: white; padding: 12px 20px; border-radius: 12px;
      font-size: 13px; font-weight: 600; border: 1px solid rgba(255,255,255,0.1);
      box-shadow: 0 8px 32px rgba(0,0,0,0.4);
      animation: slideUp 0.25s ease forwards;
    }

    /* Status badge */
    .status-badge {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 4px 12px; border-radius: 999px; font-size: 11px; font-weight: 600;
    }
  `}</style>
);

// ─────────────────────────────────────────────────────────────
// TOAST NOTIFICATION
// ─────────────────────────────────────────────────────────────
const Toast = ({ message, onClose }) => {
  useEffect(() => {
    const t = setTimeout(onClose, 2800);
    return () => clearTimeout(t);
  }, [onClose]);
  return <div className="toast">{message}</div>;
};

// ─────────────────────────────────────────────────────────────
// SHIRT SVG
// ─────────────────────────────────────────────────────────────
const TShirtBackground = ({ color, stroke, view }) => {
  const paths = {
    front: `M 18 8 C 18 8 28 3 38 2 L 50 0 L 62 2 C 72 3 82 8 82 8 L 100 22 L 88 36 L 80 30 L 80 98 L 20 98 L 20 30 L 12 36 L 0 22 Z`,
    back:  `M 18 8 C 18 8 28 3 38 2 L 50 0 L 62 2 C 72 3 82 8 82 8 L 100 22 L 88 36 L 80 30 L 80 98 L 20 98 L 20 30 L 12 36 L 0 22 Z`,
    left:  `M 20 5 Q 50 0 80 5 L 90 50 L 80 98 L 20 98 L 10 50 Z`,
    right: `M 20 5 Q 50 0 80 5 L 90 50 L 80 98 L 20 98 L 10 50 Z`,
  };
  const isLight = color === '#ffffff' || color === '#9ca3af';
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
      <defs>
        <filter id="shirt-shadow" x="-15%" y="-10%" width="130%" height="130%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodOpacity="0.12" />
        </filter>
        <linearGradient id="shirt-shine" x1="10%" y1="0%" x2="90%" y2="100%">
          <stop offset="0%" stopColor="white" stopOpacity={isLight ? "0.08" : "0.18"} />
          <stop offset="60%" stopColor="white" stopOpacity="0" />
          <stop offset="100%" stopColor="black" stopOpacity="0.08" />
        </linearGradient>
      </defs>
      <path d={paths[view] || paths.front} fill={color} stroke={stroke} strokeWidth="0.7"
        strokeLinejoin="round" filter="url(#shirt-shadow)" />
      <path d={paths[view] || paths.front} fill="url(#shirt-shine)" />
    </svg>
  );
};

// ─────────────────────────────────────────────────────────────
// KONVA NODES
// ─────────────────────────────────────────────────────────────
const KonvaImageNode = ({ node, isSelected, onSelect, onChange, isReadOnly }) => {
  const [image, setImage] = useState(null);
  const imgRef = useRef(null);
  const trRef = useRef(null);

  useEffect(() => {
    if (!node.url) return;
    const img = new window.Image();
    img.crossOrigin = 'Anonymous';
    img.src = node.url;
    img.onload = () => setImage(img);
  }, [node.url]);

  useEffect(() => {
    if (isSelected && trRef.current && imgRef.current) {
      trRef.current.nodes([imgRef.current]);
      trRef.current.getLayer()?.batchDraw();
    }
  }, [isSelected]);

  if (!image) return null;
  return (
    <>
      <KonvaImage
        ref={imgRef}
        image={image}
        x={node.x} y={node.y}
        width={node.width} height={node.height}
        rotation={node.rotation || 0}
        scaleX={node.scaleX || 1} scaleY={node.scaleY || 1}
        draggable={!isReadOnly}
        onClick={onSelect} onTouchStart={onSelect}
        onDragEnd={e => onChange({ ...node, x: e.target.x(), y: e.target.y() })}
        onTransformEnd={e => {
          const n = e.target;
          onChange({ ...node, x: n.x(), y: n.y(), scaleX: n.scaleX(), scaleY: n.scaleY(), rotation: n.rotation() });
        }}
      />
      {isSelected && !isReadOnly && (
        <Transformer ref={trRef} anchorSize={9} anchorCornerRadius={3}
          borderStroke="#5b5bd6" anchorStroke="#5b5bd6" anchorFill="#fff"
          anchorStrokeWidth={2} borderStrokeWidth={1.5} keepRatio={true} rotateEnabled={true} />
      )}
    </>
  );
};

const KonvaTextNode = ({ node, isSelected, onSelect, onChange, isReadOnly }) => {
  const textRef = useRef(null);
  const trRef = useRef(null);

  useEffect(() => {
    if (isSelected && trRef.current && textRef.current) {
      trRef.current.nodes([textRef.current]);
      trRef.current.getLayer()?.batchDraw();
    }
  }, [isSelected]);

  return (
    <>
      <Text
        ref={textRef} id={node.id} text={node.text}
        x={node.x} y={node.y}
        fontSize={node.fontSize || 24} fill={node.fill || '#000000'}
        fontFamily={node.fontFamily || 'Georgia'} fontStyle={node.fontStyle || 'bold'}
        rotation={node.rotation || 0} scaleX={node.scaleX || 1} scaleY={node.scaleY || 1}
        draggable={!isReadOnly}
        onClick={onSelect} onTouchStart={onSelect}
        onDragEnd={e => onChange({ ...node, x: e.target.x(), y: e.target.y() })}
        onTransformEnd={e => {
          const n = e.target;
          onChange({ ...node, x: n.x(), y: n.y(), scaleX: n.scaleX(), scaleY: n.scaleY(), rotation: n.rotation() });
        }}
      />
      {isSelected && !isReadOnly && (
        <Transformer ref={trRef} anchorSize={9} anchorCornerRadius={3}
          borderStroke="#5b5bd6" anchorStroke="#5b5bd6" anchorFill="#fff"
          anchorStrokeWidth={2} borderStrokeWidth={1.5} keepRatio={false} rotateEnabled={true} />
      )}
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// LANDING PAGE
// ─────────────────────────────────────────────────────────────
const LandingPage = () => {
  const [scrolled, setScrolled] = useState(false);
  const [heroLoaded, setHeroLoaded] = useState(false);
  const [galleryFilter, setGalleryFilter] = useState('All');

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 30);
    window.addEventListener('scroll', fn, { passive: true });
    setTimeout(() => setHeroLoaded(true), 100);
    return () => window.removeEventListener('scroll', fn);
  }, []);

  const categories = ['All', 'Corporate', 'Street', 'Sports', 'Creative', 'Events', 'Education', 'Music'];
  const filteredGallery = galleryFilter === 'All' ? GALLERY_ITEMS : GALLERY_ITEMS.filter(g => g.category === galleryFilter);

  return (
    <div className="min-h-screen bg-[#080808] text-white body grain overflow-x-hidden">
      <GlobalStyles />

      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled ? 'bg-black/75 backdrop-blur-2xl border-b border-white/[0.05] py-3' : 'py-5'
      }`}>
        <div className="max-w-7xl mx-auto px-6 flex justify-between items-center">
          <div className="display text-2xl text-white tracking-[0.12em]">CENZI</div>
          <div className="hidden md:flex items-center gap-8">
            <a href="#gallery" className="text-xs font-medium text-white/40 hover:text-white/70 tracking-[0.1em] uppercase transition-colors duration-200">Gallery</a>
            <a href="#services" className="text-xs font-medium text-white/40 hover:text-white/70 tracking-[0.1em] uppercase transition-colors duration-200">Services</a>
            <a href="#pricing" className="text-xs font-medium text-white/40 hover:text-white/70 tracking-[0.1em] uppercase transition-colors duration-200">Pricing</a>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/admin" className="text-xs font-medium text-white/30 hover:text-white/60 tracking-[0.12em] uppercase transition-colors duration-200">Admin</Link>
            <Link to="/design" className="btn-press bg-white text-black px-5 py-2.5 rounded-full text-xs font-semibold tracking-[0.04em] hover:bg-white/90 transition-all duration-200 flex items-center gap-2 shadow-[0_0_20px_rgba(255,255,255,0.08)]">
              Start Designing <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section className="relative h-screen w-full flex items-center overflow-hidden" style={{
        backgroundImage: 'url(/dtf-studio.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed'
      }}>
        <div className="absolute inset-0 bg-black/65" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/50 to-black/60" />
        <div className={`relative z-10 max-w-6xl mx-auto px-6 w-full transition-all duration-1000 ${heroLoaded ? 'opacity-100' : 'opacity-0'}`}>
          <div className="fade-up delay-1 mb-8 inline-flex items-center gap-2 bg-white/[0.08] border border-white/[0.15] px-4 py-2.5 rounded-full backdrop-blur-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[11px] tracking-[0.18em] uppercase text-white/70 font-medium">Premium DTF Printing · Sri Lanka</span>
          </div>
          <h1 className="display fade-up delay-2 text-[clamp(60px,12vw,160px)] leading-[0.9] mb-8 tracking-[0.02em] max-w-3xl">
            PRINT<br /><span className="shimmer-text">YOUR</span><br />VISION
          </h1>
          <p className="fade-up delay-3 text-white/70 text-base sm:text-lg max-w-2xl leading-relaxed mb-10">
            Professional custom T-shirt printing with our advanced 4-view design studio. State-of-the-art DTF technology — from concept to your door.
          </p>
          <div className="fade-up delay-4 flex flex-col sm:flex-row gap-4">
            <Link to="/design" className="btn-press group bg-white text-black px-8 py-3.5 rounded-full font-semibold text-sm hover:bg-white/90 transition-all duration-200 flex items-center gap-2.5 shadow-[0_8px_32px_rgba(255,255,255,0.15)] w-fit">
              Open Design Studio
              <span className="w-6 h-6 bg-black text-white rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-200"><ArrowRight size={12} /></span>
            </Link>
            <a href="#gallery" className="btn-press border border-white/[0.25] text-white px-8 py-3.5 rounded-full font-medium text-sm hover:border-white/50 hover:bg-white/[0.1] transition-all duration-200 flex items-center gap-2 backdrop-blur-sm bg-white/[0.05] w-fit">
              <Camera size={15} /> View Gallery
            </a>
          </div>
        </div>
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 opacity-30">
          <div className="w-px h-10 bg-gradient-to-b from-transparent to-white/60" />
          <span className="text-[9px] tracking-[0.2em] uppercase text-white/50">Scroll</span>
        </div>
      </section>

      {/* TICKER */}
      <div className="border-y border-white/[0.05] py-5 overflow-hidden bg-white/[0.015]" style={{ marginBottom: '8rem' }}>
        <div className="ticker-inner">
          {[...Array(4)].map((_, i) => (
            <span key={i} className="display text-xl md:text-2xl text-white/30 tracking-[0.15em] px-10">
              CUSTOM PRINTING ·&ensp; PREMIUM QUALITY ·&ensp; DTF TECHNOLOGY ·&ensp; FAST TURNAROUND ·&ensp; BULK DISCOUNTS ·&ensp;
            </span>
          ))}
        </div>
      </div>

      {/* GALLERY SECTION */}
      <section id="gallery" className="px-6 max-w-7xl mx-auto mb-32">
        <div className="flex flex-col md:flex-row items-start md:items-end justify-between mb-12 gap-6">
          <div>
            <p className="text-white/25 text-[11px] tracking-[0.2em] uppercase mb-3">Inspiration & Examples</p>
            <h2 className="display text-5xl sm:text-7xl leading-none">DESIGN<br />GALLERY</h2>
          </div>
          <Link to="/design" className="btn-press flex items-center gap-2 bg-white/[0.06] border border-white/[0.12] text-white/70 px-5 py-3 rounded-full text-xs font-semibold tracking-[0.06em] hover:bg-white/[0.1] hover:text-white transition-all duration-200">
            <PenTool size={13} /> Start Your Design
          </Link>
        </div>

        {/* Category filter */}
        <div className="flex gap-2 flex-wrap mb-10">
          {categories.map(cat => (
            <button key={cat} onClick={() => setGalleryFilter(cat)}
              className={`btn-press px-4 py-2 rounded-full text-[11px] font-semibold uppercase tracking-[0.1em] transition-all duration-200 ${galleryFilter === cat ? 'bg-white text-black' : 'bg-white/[0.04] text-white/40 hover:text-white/60 border border-white/[0.08] hover:border-white/20'}`}>
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredGallery.map((item, idx) => (
            <div key={item.id} className="gallery-card" style={{ aspectRatio: '3/4', background: item.color, animationDelay: `${idx * 0.06}s` }}>
              {/* Shirt mockup */}
              <div className="absolute inset-0 flex items-center justify-center p-8 opacity-30">
                <TShirtBackground color={item.color === '#ffffff' ? '#f0f0f0' : item.color} stroke={item.color === '#ffffff' ? '#d1d5db' : 'rgba(255,255,255,0.3)'} view="front" />
              </div>
              {/* Accent bar */}
              <div className="absolute top-0 left-0 right-0 h-1" style={{ background: item.accent }} />
              {/* Category badge */}
              <div className="absolute top-4 left-4">
                <span className="text-[9px] font-bold uppercase tracking-[0.16em] px-3 py-1 rounded-full" style={{ background: item.accent + '22', color: item.accent, border: `1px solid ${item.accent}44` }}>
                  {item.category}
                </span>
              </div>
              <div className="overlay" />
              <div className="info">
                <p className="font-bold text-white text-sm mb-1">{item.title}</p>
                <p className="text-white/50 text-xs leading-relaxed">{item.description}</p>
                <Link to="/design" className="mt-3 flex items-center gap-1.5 text-white/70 text-[11px] font-semibold hover:text-white transition-colors duration-150">
                  Try this style <ArrowRight size={11} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SERVICES */}
      <section id="services" className="px-6 py-4 max-w-7xl mx-auto mb-32">
        <div className="flex items-end justify-between mb-16">
          <h2 className="display text-5xl sm:text-7xl leading-none">WHAT WE DO</h2>
          <span className="text-white/25 text-xs tracking-[0.16em] uppercase hidden md:block mb-1">04 core services</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[
            { num: '01', icon: '✦', title: 'Custom DTF Printing', desc: 'Direct-to-Film technology delivers vibrant, wash-resistant designs with unmatched detail on any color fabric.' },
            { num: '02', icon: '◈', title: 'Bulk Order Discounts', desc: 'Automatic tiered pricing. Order 15+ pieces for 5% off, 50+ for 10%. No coupon codes, no minimum hoops.' },
            { num: '03', icon: '◎', title: '4-View Design Studio', desc: 'Place graphics on front, back, and both sleeves. Our advanced canvas editor gives you pixel-perfect control.' },
            { num: '04', icon: '⬡', title: 'Island-wide Delivery', desc: 'We deliver across all Sri Lanka via registered courier. Colombo pickups welcome. WhatsApp us anytime.' },
          ].map((item) => (
            <div key={item.num} className="card-lift group border border-white/[0.07] rounded-2xl p-8 bg-white/[0.015] cursor-default" style={{ backdropFilter: 'blur(8px)' }}>
              <div className="flex justify-between items-start mb-14">
                <span className="text-white/15 text-[11px] tracking-[0.14em] font-medium">{item.num}</span>
                <span className="text-white/15 text-2xl group-hover:text-indigo-400 transition-colors duration-300">{item.icon}</span>
              </div>
              <h3 className="display text-[2rem] mb-3 leading-none">{item.title}</h3>
              <p className="text-white/45 text-sm leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="px-6 max-w-7xl mx-auto mb-32">
        <div className="flex items-end justify-between mb-16">
          <h2 className="display text-5xl sm:text-7xl leading-none">PRICING</h2>
          <span className="text-white/25 text-xs tracking-[0.16em] uppercase hidden md:block mb-1">Transparent & simple</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { tier: 'Budget', price: 'Rs. 1,500', sub: 'Starting price', desc: 'Great for basics. Standard cotton, single print zone.', badge: null },
            { tier: 'Corporate', price: 'Rs. 2,500', sub: 'Most popular', desc: 'Premium fabric with up to 2 print zones. Best value.', badge: 'Popular' },
            { tier: 'Premium', price: 'Rs. 3,500', sub: 'Top tier', desc: 'Luxury fabric, full 4-view print, priority production.', badge: null },
          ].map(item => (
            <div key={item.tier} className={`card-lift border rounded-2xl p-8 relative ${item.badge ? 'border-white/25 bg-white/[0.04]' : 'border-white/[0.07] bg-white/[0.015]'}`}>
              {item.badge && (
                <div className="absolute -top-3 left-6 bg-white text-black text-[10px] font-bold px-3 py-1 rounded-full tracking-wider">{item.badge}</div>
              )}
              <p className="text-white/30 text-[10px] uppercase tracking-[0.16em] mb-3">{item.tier}</p>
              <p className="display text-5xl mb-1">{item.price}</p>
              <p className="text-white/25 text-xs mb-6">{item.sub} / shirt</p>
              <p className="text-white/45 text-sm leading-relaxed mb-8">{item.desc}</p>
              <Link to="/design" className="btn-press flex items-center justify-center gap-2 border border-white/[0.15] text-white/70 py-3 rounded-xl text-sm font-semibold hover:border-white/35 hover:text-white hover:bg-white/[0.05] transition-all duration-200">
                Design Now <ArrowRight size={13} />
              </Link>
            </div>
          ))}
        </div>
        <div className="mt-6 p-6 border border-white/[0.07] rounded-2xl bg-white/[0.01] text-center">
          <p className="text-white/40 text-sm"><span className="text-emerald-400 font-semibold">5% off</span> on 15+ pieces · <span className="text-emerald-400 font-semibold">10% off</span> on 50+ pieces · Auto-applied at checkout</p>
        </div>
      </section>

      {/* STATS */}
      <section className="px-6 max-w-7xl mx-auto mb-32">
        <div className="border border-white/[0.07] rounded-3xl p-8 md:p-16 bg-white/[0.01]" style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.02) 0%, transparent 60%)' }}>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12">
            {[
              { stat: '24h', label: 'Rush turnaround' },
              { stat: '300+', label: 'Happy clients' },
              { stat: '4', label: 'Print zones' },
              { stat: '100%', label: 'Quality checked' },
            ].map((item) => (
              <div key={item.stat} className="text-center group">
                <div className="display text-5xl md:text-7xl mb-3">{item.stat}</div>
                <div className="text-white/35 text-[11px] tracking-[0.14em] uppercase">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 max-w-7xl mx-auto mb-32 text-center">
        <p className="text-white/25 text-[11px] tracking-[0.2em] uppercase mb-5">Ready when you are</p>
        <h2 className="display text-6xl sm:text-8xl md:text-[110px] leading-[0.88] mb-12">READY TO<br />CREATE?</h2>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link to="/design" className="btn-press inline-flex items-center gap-3 bg-white text-black px-10 py-4 rounded-full font-semibold text-sm hover:bg-white/90 transition-all duration-200 group shadow-[0_12px_40px_rgba(255,255,255,0.1)]">
            Open Design Studio
            <span className="w-8 h-8 bg-black text-white rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-200"><ArrowRight size={14} /></span>
          </Link>
          <a href="https://wa.me/94741336159" target="_blank" rel="noopener noreferrer"
            className="btn-press inline-flex items-center gap-2 border border-white/[0.2] text-white/70 px-10 py-4 rounded-full font-medium text-sm hover:border-white/40 hover:text-white transition-all duration-200">
            <MessageCircle size={15} /> Chat on WhatsApp
          </a>
        </div>
      </section>

      <footer className="border-t border-white/[0.05] px-6 py-12 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
          <div className="display text-2xl tracking-[0.1em]">CENZI</div>
          <div className="flex flex-col md:flex-row gap-5 md:gap-10 text-sm text-white/35">
            <a href="https://wa.me/94741336159" className="hover:text-white/65 transition-colors duration-200 font-medium">+94 74 133 6159</a>
            <span>Mon–Fri 9–6, Sat 10–4</span>
            <span>© {new Date().getFullYear()} CENZI Prints</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────
// DESIGN LAB
// ─────────────────────────────────────────────────────────────
const DesignLab = () => {
  const navigate = useNavigate();
  const { settings } = useContext(SettingsContext);
  const containerRef = useRef(null);
  const stageRefs = useRef({});
  const [scaleFactor, setScaleFactor] = useState(1);
  const [toast, setToast] = useState(null);

  const [nodes, setNodes] = useState({ front: [], back: [], left: [], right: [] });
  const [history, setHistory] = useState([{ front: [], back: [], left: [], right: [] }]);
  const [histIdx, setHistIdx] = useState(0);
  const [activeView, setActiveView] = useState('front');
  const [selectedId, setSelectedId] = useState(null);
  const [showShirt, setShowShirt] = useState(true);
  const [activePanel, setActivePanel] = useState('elements');
  const [mobilePanel, setMobilePanel] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const [config, setConfig] = useState({
    material: 'corporate',
    color: SHIRT_COLORS[0],
    sizeQuantities: { XS: 0, S: 0, M: 10, L: 0, XL: 0, '2XL': 0, '3XL': 0 },
    rush: false,
  });

  const printArea = PRINT_AREAS[activeView];
  const activeNodes = nodes[activeView] || [];
  const selectedNode = activeNodes.find(n => n.id === selectedId);
  const totalQty = Object.values(config.sizeQuantities).reduce((a, b) => a + b, 0);

  const showToast = (msg) => setToast(msg);

  useEffect(() => {
    const resize = () => {
      if (!containerRef.current) return;
      const { clientWidth: w, clientHeight: h } = containerRef.current;
      const pad = 100;
      const sx = (w - pad) / 360;
      const sy = (h - pad) / 480;
      setScaleFactor(Math.max(Math.min(sx, sy, 1.3), 0.35));
    };
    const ro = new ResizeObserver(resize);
    if (containerRef.current) ro.observe(containerRef.current);
    resize();
    return () => ro.disconnect();
  }, []);

  const commit = useCallback((newNodes) => {
    const next = history.slice(0, histIdx + 1);
    next.push(newNodes);
    setHistory(next);
    setHistIdx(next.length - 1);
    setNodes(newNodes);
  }, [history, histIdx]);

  const undo = () => { if (histIdx <= 0) return; const p = histIdx - 1; setHistIdx(p); setNodes(history[p]); setSelectedId(null); };
  const redo = () => { if (histIdx >= history.length - 1) return; const n = histIdx + 1; setHistIdx(n); setNodes(history[n]); setSelectedId(null); };

  const updateView = (newViewNodes) => commit({ ...nodes, [activeView]: newViewNodes });
  const updateNode = (u) => updateView(activeNodes.map(n => n.id === u.id ? u : n));

  const addText = (text = 'YOUR TEXT') => {
    const id = `t_${Date.now()}`;
    const newNode = { id, type: 'text', text, x: 20, y: 80, fontSize: 28, fill: '#000000', fontFamily: 'Georgia', fontStyle: 'bold', rotation: 0, scaleX: 1, scaleY: 1 };
    updateView([...activeNodes, newNode]);
    setSelectedId(id);
    setShowSuggestions(false);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) { showToast('File must be under 8MB'); return; }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const url = ev.target.result;
      const img = new window.Image();
      img.onload = () => {
        const maxDim = Math.min(printArea.width * 0.75, 160);
        const ratio = Math.min(maxDim / img.width, maxDim / img.height);
        const id = `i_${Date.now()}`;
        updateView([...activeNodes, { id, type: 'image', url, x: 20, y: 40, width: img.width * ratio, height: img.height * ratio, rotation: 0, scaleX: 1, scaleY: 1 }]);
        setSelectedId(id);
        showToast('Image added to canvas');
      };
      img.onerror = () => showToast('Could not load image.');
      img.src = url;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const deleteSelected = () => {
    if (!selectedId) return;
    updateView(activeNodes.filter(n => n.id !== selectedId));
    setSelectedId(null);
    showToast('Element deleted');
  };

  const duplicateSelected = () => {
    if (!selectedNode) return;
    const id = `${selectedNode.type[0]}_${Date.now()}`;
    const dup = { ...selectedNode, id, x: selectedNode.x + 15, y: selectedNode.y + 15 };
    updateView([...activeNodes, dup]);
    setSelectedId(id);
    showToast('Element duplicated');
  };

  const reorder = (dir) => {
    if (!selectedId) return;
    const idx = activeNodes.findIndex(n => n.id === selectedId);
    const arr = [...activeNodes];
    if (dir === 'up' && idx < arr.length - 1) [arr[idx], arr[idx+1]] = [arr[idx+1], arr[idx]];
    if (dir === 'down' && idx > 0) [arr[idx], arr[idx-1]] = [arr[idx-1], arr[idx]];
    updateView(arr);
  };

  const downloadCanvas = () => {
    setIsDownloading(true);
    setTimeout(() => {
      const stage = stageRefs.current[activeView];
      if (!stage) { setIsDownloading(false); return; }
      const uri = stage.toDataURL({ pixelRatio: 3 });
      const link = document.createElement('a');
      link.download = `cenzi-${activeView}-${Date.now()}.png`;
      link.href = uri;
      link.click();
      setIsDownloading(false);
      showToast(`${printArea.label} downloaded!`);
    }, 300);
  };

  const pricing = useMemo(() => {
    const baseP = settings.basePrices?.[config.material] || 2500;
    const printFees = settings.printFees || { front: 800, back: 800, left: 400, right: 400 };
    let printCost = 0;
    Object.entries(nodes).forEach(([view, vNodes]) => {
      if (vNodes.length > 0) printCost += (printFees[view] || 600);
    });
    const costPerShirt = baseP + printCost;
    const tiers = (settings.discountTiers || []).sort((a, b) => b.minQty - a.minQty);
    const tier = tiers.find(t => totalQty >= t.minQty);
    const disc = tier ? tier.discountPercent : 0;
    const finalPerShirt = costPerShirt * (1 - disc / 100);
    const rushFee = config.rush ? (settings.rushFee || 1500) : 0;
    return { perShirt: finalPerShirt, discount: disc, total: finalPerShirt * totalQty + rushFee };
  }, [nodes, config, settings, totalQty]);

  const canCheckout = totalQty >= 1;

  // ─── FIX: properly serialize color as plain object ───
  const handleReview = () => {
    if (!canCheckout) { showToast('Add at least 1 item in the size matrix.'); return; }
    setSelectedId(null);

    // Serialize color as plain values to avoid localStorage issues
    const safeConfig = {
      ...config,
      color: {
        name: config.color.name,
        hex: config.color.hex,
        stroke: config.color.stroke,
      },
    };

    const data = {
      design: { nodes, config: safeConfig, pricing },
      projectJson: { nodes, config: safeConfig }
    };

    try {
      localStorage.setItem('cenzi_current_order', JSON.stringify(data));
      navigate('/checkout');
    } catch (err) {
      showToast('Failed to save order data. Please try again.');
      console.error('LocalStorage error:', err);
    }
  };

  const iconBtn = (active = false, danger = false) => ({
    padding: '7px 9px', borderRadius: 9, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
    transition: 'all 0.15s ease',
    background: danger ? 'transparent' : active ? 'var(--ed-surface-2)' : 'transparent',
    border: '1px solid transparent',
    color: danger ? '#ef4444' : active ? 'var(--ed-text)' : 'var(--ed-text-muted)',
  });

  const PropertiesPanel = () => (
    <div className="space-y-5">
      <div>
        <p style={{ color: 'var(--ed-text-dim)', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.14em', marginBottom: 10, fontWeight: 600 }}>Add to Canvas</p>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => addText()}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '14px 8px', background: 'var(--ed-surface-2)', border: '1px solid var(--ed-border)', borderRadius: 12, cursor: 'pointer', transition: 'all 0.18s ease' }}
            className="btn-press"
            onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--ed-accent)'; e.currentTarget.style.background = 'var(--ed-accent-bg)'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--ed-border)'; e.currentTarget.style.background = 'var(--ed-surface-2)'; }}>
            <Type size={16} style={{ color: 'var(--ed-text-muted)' }} />
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--ed-text-muted)' }}>Text</span>
          </button>
          <label style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '14px 8px', background: 'var(--ed-surface-2)', border: '1px solid var(--ed-border)', borderRadius: 12, cursor: 'pointer', transition: 'all 0.18s ease' }}
            className="btn-press"
            onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--ed-accent)'; e.currentTarget.style.background = 'var(--ed-accent-bg)'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--ed-border)'; e.currentTarget.style.background = 'var(--ed-surface-2)'; }}>
            <ImageIcon size={16} style={{ color: 'var(--ed-text-muted)' }} />
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--ed-text-muted)' }}>Image</span>
            <input type="file" className="hidden" accept="image/png,image/jpeg,image/webp" onChange={handleFileUpload} />
          </label>
        </div>

        {/* AI Suggestions button */}
        <button
          onClick={() => setShowSuggestions(!showSuggestions)}
          style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', marginTop: 8, background: showSuggestions ? 'var(--ed-accent-bg)' : 'var(--ed-surface-2)', border: `1px solid ${showSuggestions ? 'var(--ed-accent)' : 'var(--ed-border)'}`, borderRadius: 12, cursor: 'pointer', transition: 'all 0.18s ease', color: showSuggestions ? 'var(--ed-accent)' : 'var(--ed-text-muted)', fontSize: 12, fontWeight: 600 }}
          className="btn-press">
          <Sparkles size={14} />
          Text Suggestions
          <ChevronDown size={12} style={{ marginLeft: 'auto', transform: showSuggestions ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s ease' }} />
        </button>

        {showSuggestions && (
          <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {TEXT_SUGGESTIONS.map(s => (
              <button key={s} onClick={() => addText(s)}
                style={{ padding: '5px 10px', borderRadius: 8, fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', cursor: 'pointer', background: 'var(--ed-surface)', border: '1px solid var(--ed-border)', color: 'var(--ed-text-muted)', transition: 'all 0.15s ease' }}
                className="btn-press"
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--ed-accent)'; e.currentTarget.style.color = 'var(--ed-accent)'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--ed-border)'; e.currentTarget.style.color = 'var(--ed-text-muted)'; }}>
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      <div>
        <p style={{ color: 'var(--ed-text-dim)', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.14em', marginBottom: 10, fontWeight: 600 }}>Properties</p>
        {selectedNode ? (
          <div style={{ background: 'var(--ed-surface-2)', border: '1px solid var(--ed-border)', borderRadius: 14, padding: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, gap: 4 }}>
              <div style={{ display: 'flex', gap: 4 }}>
                <button onClick={() => reorder('up')} title="Bring forward"
                  style={{ padding: '6px 8px', borderRadius: 8, background: 'var(--ed-surface)', border: '1px solid var(--ed-border)', color: 'var(--ed-text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', transition: 'all 0.15s ease' }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--ed-accent)'}
                  onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--ed-border)'}>
                  <ArrowUp size={12} />
                </button>
                <button onClick={() => reorder('down')} title="Send backward"
                  style={{ padding: '6px 8px', borderRadius: 8, background: 'var(--ed-surface)', border: '1px solid var(--ed-border)', color: 'var(--ed-text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', transition: 'all 0.15s ease' }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--ed-accent)'}
                  onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--ed-border)'}>
                  <ArrowDown size={12} />
                </button>
                <button onClick={duplicateSelected} title="Duplicate"
                  style={{ padding: '6px 8px', borderRadius: 8, background: 'var(--ed-surface)', border: '1px solid var(--ed-border)', color: 'var(--ed-text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', transition: 'all 0.15s ease' }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--ed-accent)'}
                  onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--ed-border)'}>
                  <Copy size={12} />
                </button>
              </div>
              <button onClick={deleteSelected}
                style={{ padding: '6px 8px', borderRadius: 8, background: 'rgba(239,68,68,0.07)', border: '1px solid rgba(239,68,68,0.15)', color: '#ef4444', cursor: 'pointer', display: 'flex', alignItems: 'center', transition: 'all 0.15s ease' }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.14)'}
                onMouseLeave={e => e.currentTarget.style.background = 'rgba(239,68,68,0.07)'}>
                <Trash2 size={12} />
              </button>
            </div>

            {selectedNode.type === 'text' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--ed-text-dim)', marginBottom: 6, fontWeight: 600 }}>Text Content</label>
                  <input value={selectedNode.text} onChange={e => updateNode({ ...selectedNode, text: e.target.value })} className="ed-field" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--ed-text-dim)', marginBottom: 6, fontWeight: 600 }}>Font Family</label>
                  <select value={selectedNode.fontFamily} onChange={e => updateNode({ ...selectedNode, fontFamily: e.target.value })}
                    className="ed-field" style={{ appearance: 'none' }}>
                    {FONTS.map(f => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <label style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--ed-text-dim)', fontWeight: 600 }}>Size</label>
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--ed-accent)', fontVariantNumeric: 'tabular-nums' }}>{selectedNode.fontSize}px</span>
                  </div>
                  <input type="range" min="10" max="80" className="ed-range"
                    value={selectedNode.fontSize}
                    onChange={e => updateNode({ ...selectedNode, fontSize: Number(e.target.value) })} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--ed-text-dim)', marginBottom: 8, fontWeight: 600 }}>Color</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {TEXT_COLORS.map(c => (
                      <button key={c} onClick={() => updateNode({ ...selectedNode, fill: c })}
                        style={{
                          width: 24, height: 24, borderRadius: '50%', cursor: 'pointer',
                          background: c,
                          border: selectedNode.fill === c ? '2px solid var(--ed-accent)' : '2px solid var(--ed-border)',
                          boxShadow: c === '#ffffff' ? 'inset 0 0 0 1px rgba(0,0,0,0.15)' : 'none',
                          transform: selectedNode.fill === c ? 'scale(1.15)' : 'scale(1)',
                          transition: 'all 0.15s ease',
                        }} />
                    ))}
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--ed-text-dim)', marginBottom: 8, fontWeight: 600 }}>Style</label>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {['bold', 'italic', 'normal'].map(s => (
                      <button key={s} onClick={() => updateNode({ ...selectedNode, fontStyle: s })}
                        style={{
                          flex: 1, padding: '7px 0', borderRadius: 9, fontSize: 12, fontWeight: 600,
                          textTransform: 'capitalize', cursor: 'pointer', transition: 'all 0.15s ease',
                          background: selectedNode.fontStyle === s ? 'var(--ed-accent)' : 'var(--ed-surface)',
                          color: selectedNode.fontStyle === s ? '#fff' : 'var(--ed-text-muted)',
                          border: selectedNode.fontStyle === s ? '1px solid var(--ed-accent)' : '1px solid var(--ed-border)',
                        }}>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
            {selectedNode.type === 'image' && (
              <p style={{ fontSize: 12, color: 'var(--ed-text-dim)', lineHeight: 1.6, marginTop: 4 }}>
                Drag to reposition · Corner handles to scale · Top handle to rotate
              </p>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '36px 0', border: '1.5px dashed var(--ed-border)', borderRadius: 14 }}>
            <MousePointer2 size={20} style={{ color: 'var(--ed-text-dim)', marginBottom: 8, opacity: 0.6 }} />
            <span style={{ fontSize: 12, color: 'var(--ed-text-dim)' }}>Select an element</span>
          </div>
        )}
      </div>

      {activeNodes.length > 0 && (
        <div>
          <p style={{ color: 'var(--ed-text-dim)', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.14em', marginBottom: 10, fontWeight: 600 }}>Layers ({activeNodes.length})</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {[...activeNodes].reverse().map(n => (
              <button key={n.id} onClick={() => setSelectedId(n.id)}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                  padding: '8px 12px', borderRadius: 9, fontSize: 12, fontWeight: 600,
                  cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s ease',
                  background: selectedId === n.id ? 'var(--ed-accent-bg)' : 'var(--ed-surface)',
                  color: selectedId === n.id ? 'var(--ed-accent)' : 'var(--ed-text-muted)',
                  border: selectedId === n.id ? '1px solid rgba(91,91,214,0.3)' : '1px solid var(--ed-border)',
                }}>
                {n.type === 'text' ? <Type size={11} /> : <ImageIcon size={11} />}
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{n.type === 'text' ? n.text : 'Image'}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const GarmentPanel = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <p style={{ color: 'var(--ed-text-dim)', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.14em', marginBottom: 10, fontWeight: 600 }}>Quality Tier</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {Object.entries(settings.basePrices || {}).map(([m, p]) => (
            <button key={m} onClick={() => setConfig({ ...config, material: m })}
              style={{
                width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '11px 14px', borderRadius: 12, fontSize: 13, fontWeight: 600,
                textTransform: 'capitalize', cursor: 'pointer', transition: 'all 0.18s ease',
                background: config.material === m ? 'var(--ed-accent-bg)' : 'var(--ed-surface)',
                color: config.material === m ? 'var(--ed-accent)' : 'var(--ed-text-muted)',
                border: config.material === m ? '1.5px solid var(--ed-accent)' : '1px solid var(--ed-border)',
              }}
              className="btn-press">
              <span>{m}</span>
              <span style={{ fontSize: 11, opacity: 0.6 }}>{formatRs(p)}/shirt</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <p style={{ color: 'var(--ed-text-dim)', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.14em', marginBottom: 10, fontWeight: 600 }}>Shirt Color</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          {SHIRT_COLORS.map(c => (
            <button key={c.hex} onClick={() => setConfig({ ...config, color: c })}
              style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
                padding: 10, borderRadius: 12, cursor: 'pointer', transition: 'all 0.18s ease',
                background: config.color.hex === c.hex ? 'var(--ed-accent-bg)' : 'var(--ed-surface)',
                border: config.color.hex === c.hex ? '1.5px solid var(--ed-accent)' : '1px solid var(--ed-border)',
              }}
              className="btn-press">
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: c.hex, border: `1.5px solid ${c.stroke}`, boxShadow: config.color.hex === c.hex ? '0 0 0 2px rgba(91,91,214,0.2)' : 'none' }} />
              <span style={{ fontSize: 9, color: 'var(--ed-text-dim)', textAlign: 'center', lineHeight: 1.3 }}>{c.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <p style={{ color: 'var(--ed-text-dim)', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.14em', marginBottom: 10, fontWeight: 600 }}>Options</p>
        <button onClick={() => setConfig({ ...config, rush: !config.rush })}
          style={{
            width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '11px 14px', borderRadius: 12, fontSize: 13, fontWeight: 600,
            cursor: 'pointer', transition: 'all 0.18s ease',
            background: config.rush ? 'rgba(245,158,11,0.07)' : 'var(--ed-surface)',
            color: config.rush ? '#d97706' : 'var(--ed-text-muted)',
            border: config.rush ? '1.5px solid rgba(245,158,11,0.35)' : '1px solid var(--ed-border)',
          }}
          className="btn-press">
          <span>Rush Order (24h)</span>
          <span style={{ fontSize: 11, opacity: 0.6 }}>+{formatRs(settings.rushFee)}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="editor-root" style={{ display: 'flex', flexDirection: 'column', height: '100dvh', background: 'var(--ed-bg)', color: 'var(--ed-text)', fontFamily: "'DM Sans', sans-serif", overflow: 'hidden' }}>
      <GlobalStyles />
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      {/* TOPBAR */}
      <header style={{ height: 54, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px', background: 'var(--ed-surface)', borderBottom: '1px solid var(--ed-border)', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Link to="/" style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 22, letterSpacing: '0.1em', color: 'var(--ed-text)', textDecoration: 'none' }}>CENZI</Link>
          <div style={{ width: 1, height: 18, background: 'var(--ed-border)' }} />
          <span style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.16em', color: 'var(--ed-text-muted)' }} className="hidden sm:block">Design Studio</span>
        </div>

        {/* View selector */}
        <div style={{ display: 'flex', alignItems: 'center', background: 'var(--ed-surface-2)', border: '1px solid var(--ed-border)', borderRadius: 12, padding: 4, gap: 2 }} className="hidden md:flex">
          {Object.entries(PRINT_AREAS).map(([v, area]) => (
            <button key={v} onClick={() => { setActiveView(v); setSelectedId(null); }}
              style={{
                position: 'relative', padding: '6px 14px', borderRadius: 9, fontSize: 11, fontWeight: 700,
                textTransform: 'uppercase', letterSpacing: '0.07em', cursor: 'pointer', transition: 'all 0.18s ease',
                background: activeView === v ? 'var(--ed-surface)' : 'transparent',
                color: activeView === v ? 'var(--ed-text)' : 'var(--ed-text-dim)',
                border: activeView === v ? '1px solid var(--ed-border)' : '1px solid transparent',
                boxShadow: activeView === v ? '0 1px 4px rgba(0,0,0,0.06)' : 'none',
              }}
              className="btn-press">
              {area.label}
              {nodes[v].length > 0 && (
                <span style={{ position: 'absolute', top: 2, right: 2, width: 5, height: 5, borderRadius: '50%', background: 'var(--ed-accent)' }} />
              )}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <button onClick={undo} disabled={histIdx <= 0} title="Undo"
            style={{ ...iconBtn(), opacity: histIdx <= 0 ? 0.3 : 1 }}>
            <RotateCcw size={14} />
          </button>
          <button onClick={redo} disabled={histIdx >= history.length - 1} title="Redo"
            style={{ ...iconBtn(), opacity: histIdx >= history.length - 1 ? 0.3 : 1 }}>
            <RotateCw size={14} />
          </button>
          <div style={{ width: 1, height: 18, background: 'var(--ed-border)', margin: '0 4px' }} />
          <button onClick={() => setShowShirt(!showShirt)} title={showShirt ? 'Hide shirt' : 'Show shirt'}
            style={iconBtn()}>
            {showShirt ? <Eye size={14} /> : <EyeOff size={14} />}
          </button>
          <button onClick={downloadCanvas} title="Download current view"
            style={{ ...iconBtn(), opacity: isDownloading ? 0.5 : 1 }}>
            {isDownloading ? <span className="spin-anim" style={{ display: 'inline-flex' }}><RefreshCw size={14} /></span> : <Download size={14} />}
          </button>
          <button onClick={handleReview}
            disabled={!canCheckout}
            style={{
              marginLeft: 6, display: 'flex', alignItems: 'center', gap: 6,
              padding: '8px 18px', borderRadius: 10, fontSize: 12, fontWeight: 700,
              cursor: canCheckout ? 'pointer' : 'not-allowed', opacity: canCheckout ? 1 : 0.35,
              background: 'var(--ed-accent)', color: '#fff', border: 'none',
              transition: 'all 0.18s ease', boxShadow: '0 2px 12px rgba(91,91,214,0.3)',
            }}
            className="btn-press">
            Review Order <ArrowRight size={13} />
          </button>
        </div>
      </header>

      {/* MOBILE VIEW SELECTOR */}
      <div style={{ display: 'flex', alignItems: 'center', padding: '8px 12px', gap: 4, background: 'var(--ed-surface)', borderBottom: '1px solid var(--ed-border)', flexShrink: 0 }} className="md:hidden">
        {Object.entries(PRINT_AREAS).map(([v, area]) => (
          <button key={v} onClick={() => { setActiveView(v); setSelectedId(null); }}
            style={{
              flex: 1, position: 'relative', padding: '7px 0', borderRadius: 9,
              fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em',
              cursor: 'pointer', transition: 'all 0.18s ease',
              background: activeView === v ? 'var(--ed-accent)' : 'var(--ed-surface-2)',
              color: activeView === v ? '#fff' : 'var(--ed-text-dim)',
              border: '1px solid ' + (activeView === v ? 'var(--ed-accent)' : 'var(--ed-border)'),
            }}
            className="btn-press">
            {area.label}
            {nodes[v].length > 0 && activeView !== v && (
              <span style={{ position: 'absolute', top: 2, right: 2, width: 5, height: 5, borderRadius: '50%', background: 'var(--ed-accent)' }} />
            )}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>

        {/* LEFT PANEL */}
        <aside style={{ width: 240, flexShrink: 0, display: 'flex', flexDirection: 'column', background: 'var(--ed-surface)', borderRight: '1px solid var(--ed-border)', overflow: 'hidden' }} className="hidden lg:flex panel-scroll">
          <div style={{ display: 'flex', borderBottom: '1px solid var(--ed-border)', flexShrink: 0 }}>
            {['elements', 'garment'].map(p => (
              <button key={p} onClick={() => setActivePanel(p)}
                style={{
                  flex: 1, padding: '13px 0', fontSize: 10, fontWeight: 700,
                  textTransform: 'uppercase', letterSpacing: '0.12em', cursor: 'pointer',
                  background: 'transparent', border: 'none', transition: 'all 0.18s ease',
                  color: activePanel === p ? 'var(--ed-accent)' : 'var(--ed-text-dim)',
                  borderBottom: activePanel === p ? '2px solid var(--ed-accent)' : '2px solid transparent',
                }}>
                {p}
              </button>
            ))}
          </div>
          <div style={{ flex: 1, padding: 16, overflowY: 'auto' }} className="panel-scroll">
            {activePanel === 'elements' ? <PropertiesPanel /> : <GarmentPanel />}
          </div>
        </aside>

        {/* CANVAS */}
        <main ref={containerRef}
          style={{
            flex: 1, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
            background: 'var(--ed-bg)',
            backgroundImage: 'radial-gradient(var(--ed-border) 1px, transparent 1px)',
            backgroundSize: '22px 22px',
          }}>

          <div style={{ position: 'relative', transform: `scale(${scaleFactor})`, transformOrigin: 'center center', width: 360, height: 480 }}>
            {showShirt && (
              <div style={{ position: 'absolute', inset: 0, padding: 24, zIndex: 0, pointerEvents: 'none', userSelect: 'none' }}>
                <TShirtBackground color={config.color.hex} stroke={config.color.stroke} view={activeView} />
              </div>
            )}

            <div style={{
              position: 'absolute', zIndex: 10,
              width: printArea.width,
              height: printArea.height,
              top: activeView === 'front' || activeView === 'back' ? 95 : 140,
              left: '50%',
              transform: 'translateX(-50%)',
            }}>
              <Stage
                ref={el => { stageRefs.current[activeView] = el; }}
                width={printArea.width}
                height={printArea.height}
                onMouseDown={e => { if (e.target.attrs.name === 'bg') setSelectedId(null); }}
                onTouchStart={e => { if (e.target.attrs.name === 'bg') setSelectedId(null); }}>
                <Layer>
                  <Rect width={printArea.width} height={printArea.height} name="bg" fill="transparent" />
                  {activeNodes.map(n =>
                    n.type === 'text'
                      ? <KonvaTextNode key={n.id} node={n} isSelected={selectedId === n.id} onSelect={() => setSelectedId(n.id)} onChange={updateNode} isReadOnly={false} />
                      : <KonvaImageNode key={n.id} node={n} isSelected={selectedId === n.id} onSelect={() => setSelectedId(n.id)} onChange={updateNode} isReadOnly={false} />
                  )}
                </Layer>
              </Stage>
              <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 20, border: '1px dashed rgba(0,0,0,0.1)', borderRadius: 4 }} />
            </div>
          </div>

          <div style={{ position: 'absolute', bottom: 20, left: '50%', transform: 'translateX(-50%)', display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 4, height: 4, borderRadius: '50%', background: 'var(--ed-border)' }} />
            <span style={{ fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.2em', color: 'var(--ed-text-dim)' }}>
              {printArea.label} · {printArea.width} × {printArea.height}px
            </span>
            <div style={{ width: 4, height: 4, borderRadius: '50%', background: 'var(--ed-border)' }} />
          </div>

          {/* Mobile bottom bar */}
          <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px', background: 'var(--ed-surface)', backdropFilter: 'blur(8px)', borderTop: '1px solid var(--ed-border)' }} className="lg:hidden">
            <button onClick={() => setMobilePanel(!mobilePanel)}
              style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--ed-text-muted)', fontSize: 12, fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer' }}>
              <Settings size={14} /> Tools & Options
            </button>
            <button onClick={handleReview} disabled={!canCheckout}
              style={{
                display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 9, fontSize: 12, fontWeight: 700,
                background: 'var(--ed-accent)', color: '#fff', border: 'none', cursor: canCheckout ? 'pointer' : 'not-allowed', opacity: canCheckout ? 1 : 0.35,
              }}
              className="btn-press">
              Review <ArrowRight size={12} />
            </button>
          </div>
        </main>

        {/* RIGHT PANEL */}
        <aside style={{ width: 272, flexShrink: 0, display: 'flex', flexDirection: 'column', background: 'var(--ed-surface)', borderLeft: '1px solid var(--ed-border)', overflow: 'hidden' }} className="hidden xl:flex panel-scroll">
          <div style={{ padding: 20, borderBottom: '1px solid var(--ed-border)' }}>
            <p style={{ color: 'var(--ed-text-dim)', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.14em', marginBottom: 14, fontWeight: 600 }}>Size Quantities</p>
            <div>
              {SIZES.map(sz => (
                <div key={sz} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--ed-border)' }}>
                  <span style={{ fontSize: 13, fontWeight: 700, width: 32, color: config.sizeQuantities[sz] > 0 ? 'var(--ed-text)' : 'var(--ed-text-dim)' }}>{sz}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button
                      onClick={() => setConfig({ ...config, sizeQuantities: { ...config.sizeQuantities, [sz]: Math.max(0, config.sizeQuantities[sz] - 1) } })}
                      style={{ width: 28, height: 28, borderRadius: 8, background: 'var(--ed-surface-2)', border: '1px solid var(--ed-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--ed-text-muted)' }}
                      className="btn-press">
                      <Minus size={11} />
                    </button>
                    <span style={{ width: 28, textAlign: 'center', fontSize: 13, fontWeight: 800, fontVariantNumeric: 'tabular-nums', color: config.sizeQuantities[sz] > 0 ? 'var(--ed-accent)' : 'var(--ed-text-dim)' }}>
                      {config.sizeQuantities[sz]}
                    </span>
                    <button
                      onClick={() => setConfig({ ...config, sizeQuantities: { ...config.sizeQuantities, [sz]: config.sizeQuantities[sz] + 1 } })}
                      style={{ width: 28, height: 28, borderRadius: 8, background: 'var(--ed-surface-2)', border: '1px solid var(--ed-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--ed-text-muted)' }}
                      className="btn-press">
                      <Plus size={11} />
                    </button>
                  </div>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, marginTop: 4 }}>
                <span style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--ed-text-dim)', fontWeight: 600 }}>Total</span>
                <span style={{ fontWeight: 900, fontSize: 16, color: totalQty > 0 ? 'var(--ed-accent)' : 'var(--ed-text-dim)', fontVariantNumeric: 'tabular-nums' }}>{totalQty}</span>
              </div>
            </div>
          </div>

          <div style={{ padding: 20, flex: 1, display: 'flex', flexDirection: 'column', overflowY: 'auto' }} className="panel-scroll">
            <p style={{ color: 'var(--ed-text-dim)', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.14em', marginBottom: 14, fontWeight: 600 }}>Cost Estimate</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16, flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--ed-text-muted)' }}>
                <span>Base <span style={{ color: 'var(--ed-text-dim)', textTransform: 'capitalize' }}>({config.material})</span></span>
                <span style={{ fontVariantNumeric: 'tabular-nums' }}>{formatRs(settings.basePrices?.[config.material] || 2500)}</span>
              </div>
              {Object.entries(nodes).filter(([, v]) => v.length > 0).map(([view]) => (
                <div key={view} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--ed-text-muted)' }}>
                  <span style={{ textTransform: 'capitalize' }}>{view} print</span>
                  <span style={{ fontVariantNumeric: 'tabular-nums' }}>+ {formatRs(settings.printFees?.[view] || 600)}</span>
                </div>
              ))}
              {pricing.discount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#16a34a', fontWeight: 700 }}>
                  <span>Bulk discount</span>
                  <span>−{pricing.discount}%</span>
                </div>
              )}
              {config.rush && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#d97706', fontWeight: 600 }}>
                  <span>Rush fee</span>
                  <span style={{ fontVariantNumeric: 'tabular-nums' }}>+ {formatRs(settings.rushFee)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, paddingTop: 10, borderTop: '1px solid var(--ed-border)', color: 'var(--ed-text-muted)' }}>
                <span>Per shirt</span>
                <span style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{formatRs(pricing.perShirt)}</span>
              </div>
            </div>

            <div style={{ background: 'linear-gradient(135deg, var(--ed-accent-bg) 0%, #f8f8ff 100%)', border: '1.5px solid rgba(91,91,214,0.2)', borderRadius: 16, padding: 18, marginBottom: 12 }}>
              <p style={{ color: 'var(--ed-text-dim)', fontSize: 11, marginBottom: 4 }}>Total estimate</p>
              <p style={{ fontSize: 28, fontWeight: 900, color: 'var(--ed-accent)', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>{formatRs(pricing.total)}</p>
              {totalQty > 0 && (
                <p style={{ color: 'var(--ed-text-dim)', fontSize: 11, marginTop: 4 }}>{totalQty} pcs × {formatRs(pricing.perShirt)}</p>
              )}
            </div>

            {totalQty > 0 && totalQty < 15 && (
              <div style={{ marginBottom: 12, padding: '10px 14px', background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: 12 }}>
                <p style={{ color: '#b45309', fontSize: 12, fontWeight: 600 }}>Add {15 - totalQty} more for 5% off ↑</p>
              </div>
            )}
            {totalQty >= 15 && totalQty < 50 && (
              <div style={{ marginBottom: 12, padding: '10px 14px', background: 'rgba(22,163,74,0.06)', border: '1px solid rgba(22,163,74,0.18)', borderRadius: 12 }}>
                <p style={{ color: '#15803d', fontSize: 12, fontWeight: 700 }}>5% bulk discount applied ✓</p>
                <p style={{ color: '#16a34a', fontSize: 10, marginTop: 3, opacity: 0.6 }}>Order 50+ for 10% off</p>
              </div>
            )}
            {totalQty >= 50 && (
              <div style={{ marginBottom: 12, padding: '10px 14px', background: 'rgba(22,163,74,0.06)', border: '1px solid rgba(22,163,74,0.18)', borderRadius: 12 }}>
                <p style={{ color: '#15803d', fontSize: 12, fontWeight: 700 }}>10% bulk discount applied ✓</p>
              </div>
            )}

            <button onClick={handleReview} disabled={!canCheckout}
              style={{
                width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                padding: '14px 0', borderRadius: 12, fontSize: 13, fontWeight: 800,
                background: 'var(--ed-accent)', color: '#fff', border: 'none',
                cursor: canCheckout ? 'pointer' : 'not-allowed', opacity: canCheckout ? 1 : 0.3,
                transition: 'all 0.2s ease', boxShadow: '0 4px 20px rgba(91,91,214,0.25)',
              }}
              className="btn-press">
              Review Order <ArrowRight size={14} />
            </button>
          </div>
        </aside>
      </div>

      {/* Mobile panel overlay */}
      {mobilePanel && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }} className="lg:hidden">
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.25)', backdropFilter: 'blur(4px)' }} onClick={() => setMobilePanel(false)} />
          <div style={{ position: 'relative', background: 'var(--ed-surface)', borderRadius: '24px 24px 0 0', padding: 20, maxHeight: '75vh', overflowY: 'auto', borderTop: '1px solid var(--ed-border)' }} className="panel-scroll slide-up">
            <div style={{ width: 40, height: 4, borderRadius: 4, background: 'var(--ed-border)', margin: '0 auto 20px' }} />
            <div style={{ display: 'flex', borderBottom: '1px solid var(--ed-border)', marginBottom: 16 }}>
              {['elements', 'garment'].map(p => (
                <button key={p} onClick={() => setActivePanel(p)}
                  style={{
                    flex: 1, padding: '10px 0', fontSize: 10, fontWeight: 700,
                    textTransform: 'uppercase', letterSpacing: '0.12em', cursor: 'pointer',
                    background: 'transparent', border: 'none',
                    color: activePanel === p ? 'var(--ed-accent)' : 'var(--ed-text-dim)',
                    borderBottom: activePanel === p ? '2px solid var(--ed-accent)' : '2px solid transparent',
                  }}>
                  {p}
                </button>
              ))}
            </div>
            {activePanel === 'elements' ? <PropertiesPanel /> : <GarmentPanel />}
          </div>
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────
// CHECKOUT
// ─────────────────────────────────────────────────────────────
const CheckoutView = () => {
  const navigate = useNavigate();
  const { settings } = useContext(SettingsContext);
  const [orderData, setOrderData] = useState(null);
  const [dbOrder, setDbOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [delivery, setDelivery] = useState('pickup');
  const [parseError, setParseError] = useState(false);

  useEffect(() => {
    try {
      const data = localStorage.getItem('cenzi_current_order');
      if (data) {
        const parsed = JSON.parse(data);
        // Validate required fields
        if (!parsed.design?.config?.color?.hex) {
          throw new Error('Invalid order data - missing color');
        }
        setOrderData(parsed);
      } else {
        navigate('/design');
      }
    } catch (err) {
      console.error('Order parse error:', err);
      setParseError(true);
    }
  }, [navigate]);

  if (parseError) return (
    <div className="min-h-screen bg-[#080808] flex items-center justify-center p-6 body">
      <GlobalStyles />
      <div className="text-center">
        <AlertTriangle size={40} className="text-red-400 mx-auto mb-4" />
        <p className="text-white mb-6">Could not load order data. Please try again.</p>
        <Link to="/design" className="btn-press bg-white text-black px-6 py-3 rounded-xl font-bold text-sm">← Back to Design</Link>
      </div>
    </div>
  );

  if (!orderData) return null;

  const { config, pricing } = orderData.design;
  const totalQty = Object.values(config.sizeQuantities).reduce((a, b) => a + b, 0);
  const deliveryFee = delivery === 'courier' ? (settings.deliveryFee || 500) : 0;
  const grandTotal = (pricing?.total || 0) + deliveryFee;

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.target);
    const phone = fd.get('phone');
    if (!phone || phone.trim().length < 9) { alert('Enter a valid WhatsApp number.'); setLoading(false); return; }

    const payload = {
      customer: {
        name: fd.get('name'),
        phone: fd.get('phone'),
        deliveryMethod: delivery,
        address: fd.get('address') || 'Store Pickup'
      },
      design: {
        color: config.color?.name || config.color || 'Unknown',
        sizeQuantities: config.sizeQuantities,
        material: config.material,
      },
      pricing: { ...pricing, total: grandTotal },
      projectJson: orderData.projectJson,
    };

    try {
      const res = await axios.post(`${API_URL}/orders`, payload);
      setDbOrder(res.data);
      localStorage.removeItem('cenzi_current_order');
    } catch (err) {
      alert(handleApiError(err, 'Failed to place order. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080808] text-white body">
      <GlobalStyles />
      <nav className="border-b border-white/[0.06] px-6 py-4 flex justify-between items-center bg-[#0a0a0a]">
        <Link to="/" className="display text-2xl tracking-[0.1em]">CENZI</Link>
        <div className="flex items-center gap-2 text-[11px] tracking-[0.1em]">
          <Link to="/design" className="text-white/25 hover:text-white/50 transition-colors">Design</Link>
          <span className="text-white/20">→</span>
          <span className="text-white/70 font-semibold">Checkout</span>
          <span className="text-white/20">→</span>
          <span className="text-white/25">Confirm</span>
        </div>
      </nav>
      <div className="max-w-5xl mx-auto w-full px-6 py-12">
        {!dbOrder ? (
          <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 md:grid-cols-5 gap-8 lg:gap-12">
            <div className="md:col-span-3 space-y-7">
              <div>
                <h1 className="display text-6xl mb-1.5">CHECKOUT</h1>
                <p className="text-white/30 text-sm">Complete your order details below.</p>
              </div>
              <div className="space-y-4">
                {[
                  { label: 'Full Name', name: 'name', type: 'text', placeholder: 'Your full name' },
                  { label: 'WhatsApp Number', name: 'phone', type: 'tel', placeholder: '+94 7X XXX XXXX' },
                ].map(f => (
                  <div key={f.name}>
                    <label className="text-white/30 text-[10px] uppercase tracking-[0.14em] block mb-2">{f.label}</label>
                    <input required name={f.name} type={f.type} placeholder={f.placeholder} className="field" />
                  </div>
                ))}
                <div>
                  <label className="text-white/30 text-[10px] uppercase tracking-[0.14em] block mb-2">Delivery Method</label>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { val: 'pickup', label: 'Store Pickup', sub: 'Colombo · Free' },
                      { val: 'courier', label: 'Island-wide Courier', sub: formatRs(settings.deliveryFee) },
                    ].map(opt => (
                      <button key={opt.val} type="button" onClick={() => setDelivery(opt.val)}
                        className={`btn-press p-4 rounded-xl border text-left transition-all duration-200 ${delivery === opt.val ? 'border-white/30 bg-white/[0.07]' : 'border-white/[0.07] hover:border-white/15 hover:bg-white/[0.03]'}`}>
                        <p className="text-white text-sm font-semibold mb-0.5">{opt.label}</p>
                        <p className="text-white/35 text-xs">{opt.sub}</p>
                      </button>
                    ))}
                  </div>
                </div>
                {delivery === 'courier' && (
                  <div>
                    <label className="text-white/30 text-[10px] uppercase tracking-[0.14em] block mb-2">Delivery Address</label>
                    <textarea name="address" rows={3} placeholder="Full delivery address" className="field resize-none" />
                  </div>
                )}

                {/* Order notes */}
                <div>
                  <label className="text-white/30 text-[10px] uppercase tracking-[0.14em] block mb-2">Special Instructions (optional)</label>
                  <textarea name="notes" rows={2} placeholder="Any special requests or notes..." className="field resize-none" />
                </div>
              </div>
            </div>
            <div className="md:col-span-2">
              <div className="bg-white/[0.025] border border-white/[0.07] rounded-2xl p-6 md:sticky md:top-8">
                <h3 className="text-white font-bold text-sm mb-5 pb-4 border-b border-white/[0.06]">Order Summary</h3>

                {/* Size breakdown */}
                <div className="mb-4 pb-4 border-b border-white/[0.06]">
                  <p className="text-white/25 text-[10px] uppercase tracking-[0.12em] mb-3">Sizes</p>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(config.sizeQuantities).filter(([, q]) => q > 0).map(([sz, q]) => (
                      <div key={sz} className="px-3 py-1.5 rounded-lg bg-white/[0.06] border border-white/[0.1] text-xs font-bold text-white">
                        {sz}: {q}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-3 text-sm mb-6">
                  {[
                    ['Material', <span className="capitalize text-white/55">{config.material}</span>],
                    ['Color', <span className="text-white/55">{config.color?.name || config.color || '—'}</span>],
                    ['Total Pieces', <span className="text-white/55">{totalQty}</span>],
                    ['Per Shirt', <span className="text-white/55">{formatRs(pricing?.perShirt)}</span>],
                    ...(delivery === 'courier' ? [['Courier', <span className="text-white/55">+ {formatRs(settings.deliveryFee)}</span>]] : []),
                    ...(pricing?.discount > 0 ? [['Bulk Discount', <span className="text-emerald-400">−{pricing.discount}%</span>]] : []),
                  ].map(([label, val], i) => (
                    <div key={i} className="flex justify-between text-white/35">
                      <span>{label}</span>{val}
                    </div>
                  ))}
                </div>
                <div className="border-t border-white/[0.06] pt-4 mb-5">
                  <div className="flex justify-between items-baseline">
                    <span className="text-white/35 text-sm">Total</span>
                    <span className="text-white text-2xl font-black tabular-nums">{formatRs(grandTotal)}</span>
                  </div>
                </div>
                <button type="submit" disabled={loading}
                  className="btn-press w-full bg-white text-black py-4 rounded-xl font-bold text-sm hover:bg-white/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200">
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                      Placing Order…
                    </span>
                  ) : 'Confirm Order →'}
                </button>
                <p className="text-white/18 text-xs text-center mt-3 leading-relaxed">Bank details sent via WhatsApp after confirmation.</p>
              </div>
            </div>
          </form>
        ) : (
          <div className="max-w-lg mx-auto text-center py-16">
            <div className="w-16 h-16 mx-auto mb-8 bg-emerald-400/[0.08] border border-emerald-400/25 rounded-2xl flex items-center justify-center">
              <CheckCircle size={26} className="text-emerald-400" />
            </div>
            <h2 className="display text-6xl mb-4">ORDER PLACED!</h2>
            <p className="text-white/35 mb-2 text-sm">Your reference number</p>
            <div className="inline-block bg-white/[0.04] border border-white/[0.08] rounded-xl px-7 py-3 mb-8">
              <span className="font-mono text-xl font-bold text-white tracking-wider">{dbOrder.orderId}</span>
            </div>
            <div className="bg-white/[0.025] border border-white/[0.07] rounded-2xl p-6 text-left mb-6">
              <p className="text-white/25 text-[10px] uppercase tracking-[0.14em] mb-3">Bank Transfer Details</p>
              <pre className="text-white/60 text-sm leading-relaxed whitespace-pre-wrap font-sans">{settings.bankDetails}</pre>
            </div>
            <a href={`https://wa.me/${settings.whatsappNumber}?text=Hi%20CENZI!%20My%20order%20reference%20is%20${dbOrder.orderId}.%20Attaching%20payment%20slip%20now.`}
              target="_blank" rel="noopener noreferrer"
              className="btn-press w-full bg-[#25D366] text-white py-4 rounded-xl font-bold text-sm hover:bg-[#22c55e] transition-colors duration-200 flex items-center justify-center gap-2.5 mb-4">
              <MessageCircle size={17} /> Send Confirmation on WhatsApp
            </a>
            <Link to="/" className="block text-white/30 text-sm hover:text-white/55 transition-colors duration-200">← Back to Home</Link>
          </div>
        )}
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────
// ADMIN DASHBOARD — ENHANCED
// ─────────────────────────────────────────────────────────────
const AdminLayout = () => {
  const [token, setToken] = useState(localStorage.getItem('cenzi_admin_token'));
  const { settings, fetchSettings } = useContext(SettingsContext);
  const [orders, setOrders] = useState([]);
  const [activeTab, setActiveTab] = useState('orders');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [viewMode, setViewMode] = useState('table');
  const [selectedOrders, setSelectedOrders] = useState(new Set());
  const [bulkStatus, setBulkStatus] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [isSavingNote, setIsSavingNote] = useState(false);

  const showToast = (msg) => setToast(msg);

  const loadOrders = async () => {
    if (!token) return;
    try {
      const res = await axios.get(`${API_URL}/orders`, { headers: { Authorization: `Bearer ${token}` } });
      setOrders(res.data);
    } catch (err) {
      if (err.response?.status === 401) { setToken(null); localStorage.removeItem('cenzi_admin_token'); }
    }
  };

  useEffect(() => { loadOrders(); }, [token]);

  const displayedOrders = useMemo(() => {
    return orders.filter(o => {
      const matchesSearch = searchTerm === '' ||
        o.orderId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        o.customer?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        o.customer?.phone?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === '' || o.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [orders, searchTerm, statusFilter]);

  const updateStatus = async (id, status) => {
    try {
      await axios.put(`${API_URL}/orders/${id}/status`, { status }, { headers: { Authorization: `Bearer ${token}` } });
      loadOrders();
      showToast(`Status updated to "${status}"`);
    } catch (err) { alert(handleApiError(err)); }
  };

  const deleteOrder = async (id) => {
    if (!window.confirm('Delete this order permanently?')) return;
    try {
      await axios.delete(`${API_URL}/orders/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      setSelectedOrder(null);
      loadOrders();
      showToast('Order deleted');
    } catch (err) { alert(handleApiError(err, 'Failed to delete order')); }
  };

  const saveNote = async (orderId, note) => {
    setIsSavingNote(true);
    try {
      await axios.put(`${API_URL}/orders/${orderId}/notes`, { notes: note }, { headers: { Authorization: `Bearer ${token}` } });
      loadOrders();
      showToast('Note saved');
    } catch (err) { showToast('Failed to save note'); }
    finally { setIsSavingNote(false); }
  };

  const handleBulkStatusUpdate = async () => {
    if (!bulkStatus || selectedOrders.size === 0) return;
    for (const id of selectedOrders) {
      await axios.put(`${API_URL}/orders/${id}/status`, { status: bulkStatus }, { headers: { Authorization: `Bearer ${token}` } });
    }
    setSelectedOrders(new Set());
    setBulkStatus('');
    loadOrders();
    showToast(`${selectedOrders.size} orders updated`);
  };

  const toggleSelectOrder = (id) => {
    const next = new Set(selectedOrders);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelectedOrders(next);
  };

  const selectAll = () => {
    if (selectedOrders.size === displayedOrders.length) {
      setSelectedOrders(new Set());
    } else {
      setSelectedOrders(new Set(displayedOrders.map(o => o._id)));
    }
  };

  const exportCsv = () => {
    const header = ['Order ID', 'Customer', 'Phone', 'Delivery', 'Material', 'Color', 'Qty', 'Status', 'Total (LKR)', 'Created At'];
    const rows = displayedOrders.map(o => [
      o.orderId, o.customer?.name, o.customer?.phone, o.customer?.deliveryMethod,
      o.design?.material, o.design?.color,
      Object.values(o.design?.sizeQuantities || {}).reduce((a, b) => a + b, 0),
      o.status, o.pricing?.total || 0,
      new Date(o.createdAt).toLocaleString(),
    ]);
    let csv = header.join(',') + '\n';
    rows.forEach(r => { csv += r.map(v => `"${String(v || '').replace(/"/g, '""')}"`).join(',') + '\n'; });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `cenzi-orders-${Date.now()}.csv`; a.click();
    URL.revokeObjectURL(url);
    showToast('CSV exported');
  };

  const sendWhatsApp = (order) => {
    const msg = `Hi ${order.customer?.name}! Your CENZI order ${order.orderId} is now "${order.status}". Thank you for ordering with us!`;
    window.open(`https://wa.me/${order.customer?.phone?.replace(/\D/g, '')}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const handleSettingsUpdate = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData(e.target);
      const updated = {
        ...settings,
        basePrices: { budget: Number(fd.get('budget')), corporate: Number(fd.get('corporate')), premium: Number(fd.get('premium')) },
        printFees: { front: Number(fd.get('pf_front')), back: Number(fd.get('pf_back')), left: Number(fd.get('pf_left')), right: Number(fd.get('pf_right')) },
        rushFee: Number(fd.get('rushFee')), deliveryFee: Number(fd.get('deliveryFee')),
        whatsappNumber: fd.get('whatsappNumber'),
        bankDetails: fd.get('bankDetails'),
        discountTiers: [
          { minQty: Number(fd.get('disc1_qty')), discountPercent: Number(fd.get('disc1_pct')) },
          { minQty: Number(fd.get('disc2_qty')), discountPercent: Number(fd.get('disc2_pct')) },
        ],
      };
      await axios.put(`${API_URL}/settings`, updated, { headers: { Authorization: `Bearer ${token}` } });
      fetchSettings();
      showToast('Settings saved ✓');
    } catch (err) { alert(handleApiError(err)); }
  };

  if (!token) return (
    <div className="min-h-screen bg-[#080808] flex items-center justify-center p-6 body">
      <GlobalStyles />
      <form
        onSubmit={async e => {
          e.preventDefault();
          setLoginError(''); setLoginLoading(true);
          try {
            const res = await axios.post(`${API_URL}/auth/login`, { password: e.target.pw.value });
            setToken(res.data.token);
            localStorage.setItem('cenzi_admin_token', res.data.token);
          } catch (err) { setLoginError(handleApiError(err, 'Invalid credentials.')); }
          finally { setLoginLoading(false); }
        }}
        className="w-full max-w-xs">
        <div className="text-center mb-10">
          <div className="display text-5xl text-white tracking-[0.1em] mb-2">CENZI</div>
          <p className="text-white/25 text-xs tracking-[0.1em] uppercase">Admin Portal</p>
        </div>
        {loginError && <div className="mb-4 p-3.5 bg-red-500/[0.08] border border-red-500/[0.18] rounded-xl text-red-400 text-sm">{loginError}</div>}
        <input name="pw" type="password" placeholder="Admin password" className="field mb-3" autoComplete="current-password" required />
        <button disabled={loginLoading} className="btn-press w-full bg-white text-black py-3.5 rounded-xl font-bold text-sm hover:bg-white/90 disabled:opacity-40 transition-all duration-200">
          {loginLoading ? <span className="flex items-center justify-center gap-2"><span className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full animate-spin" />Authenticating…</span> : 'Log In →'}
        </button>
      </form>
    </div>
  );

  const STATUS_CONFIG = {
    'Awaiting WhatsApp Slip': { color: 'text-amber-400', bg: 'bg-amber-400/[0.08]', border: 'border-amber-400/[0.2]', dot: 'bg-amber-400' },
    'Paid':                   { color: 'text-blue-400',   bg: 'bg-blue-400/[0.08]',   border: 'border-blue-400/[0.2]',   dot: 'bg-blue-400' },
    'In Production':          { color: 'text-purple-400', bg: 'bg-purple-400/[0.08]', border: 'border-purple-400/[0.2]', dot: 'bg-purple-400 animate-pulse' },
    'Ready':                  { color: 'text-emerald-400',bg: 'bg-emerald-400/[0.08]',border: 'border-emerald-400/[0.2]',dot: 'bg-emerald-400' },
    'Completed':              { color: 'text-white/30',   bg: 'bg-white/[0.04]',       border: 'border-white/[0.08]',    dot: 'bg-white/25' },
    'Cancelled':              { color: 'text-red-400',    bg: 'bg-red-400/[0.08]',     border: 'border-red-400/[0.2]',   dot: 'bg-red-400' },
  };

  const totalRevenue = orders.reduce((s, o) => s + (o.pricing?.total || 0), 0);
  const pendingCount = orders.filter(o => o.status === 'Awaiting WhatsApp Slip').length;
  const inProductionCount = orders.filter(o => o.status === 'In Production').length;

  const NAV_ITEMS = [
    { id: 'orders', label: 'Orders', icon: <Package size={14} /> },
    { id: 'production', label: 'Production', icon: <Printer size={14} /> },
    { id: 'analytics', label: 'Analytics', icon: <TrendingUp size={14} /> },
    { id: 'settings', label: 'Settings', icon: <Settings size={14} /> },
  ];

  return (
    <div className="min-h-screen bg-[#080808] text-white flex body">
      <GlobalStyles />
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      {/* SIDEBAR */}
      <aside className="w-56 shrink-0 bg-[#0a0a0a] border-r border-white/[0.06] flex flex-col p-5 min-h-screen">
        <div className="display text-3xl tracking-[0.1em] text-white mb-0.5">CENZI</div>
        <p className="text-white/20 text-[10px] tracking-[0.14em] uppercase mb-10">Admin</p>
        <nav className="space-y-0.5 flex-1">
          {NAV_ITEMS.map(item => (
            <button key={item.id} onClick={() => setActiveTab(item.id)}
              className={`btn-press w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-left transition-all duration-200 ${activeTab === item.id ? 'bg-white text-black' : 'text-white/35 hover:text-white/60 hover:bg-white/[0.04]'}`}>
              {item.icon} {item.label}
              {item.id === 'orders' && pendingCount > 0 && (
                <span className="ml-auto text-[10px] font-bold bg-amber-400/[0.15] text-amber-400 px-1.5 py-0.5 rounded-full">{pendingCount}</span>
              )}
              {item.id === 'production' && inProductionCount > 0 && (
                <span className="ml-auto text-[10px] font-bold bg-purple-400/[0.15] text-purple-400 px-1.5 py-0.5 rounded-full">{inProductionCount}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="space-y-2">
          <Link to="/" className="flex items-center gap-2 text-white/20 hover:text-white/45 text-xs font-medium transition-colors duration-200 px-1">
            <ExternalLink size={11} /> View Site
          </Link>
          <button onClick={() => { setToken(null); localStorage.removeItem('cenzi_admin_token'); }}
            className="flex items-center gap-2 text-red-400/40 hover:text-red-400 text-xs font-medium transition-colors duration-200 px-1">
            <X size={13} /> Log Out
          </button>
        </div>
      </aside>

      <main className="flex-1 p-8 overflow-auto panel-scroll">

        {/* ── ORDERS TAB ── */}
        {activeTab === 'orders' && (
          <>
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6 gap-4">
              <h2 className="display text-5xl">ORDER PIPELINE</h2>
              <div className="flex items-center gap-3 flex-wrap">
                {selectedOrders.size > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="text-white/40 text-xs">{selectedOrders.size} selected</span>
                    <select value={bulkStatus} onChange={e => setBulkStatus(e.target.value)}
                      className="field text-xs py-2" style={{ padding: '7px 12px', fontSize: 12 }}>
                      <option value="">Set status…</option>
                      {Object.keys(STATUS_CONFIG).map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <button onClick={handleBulkStatusUpdate} disabled={!bulkStatus}
                      className="btn-press px-3 py-2 rounded-lg bg-white text-black text-xs font-bold disabled:opacity-30">
                      Apply
                    </button>
                  </div>
                )}
                <button onClick={() => setViewMode(v => v === 'table' ? 'cards' : 'table')}
                  className="p-2 rounded-lg border border-white/[0.07] text-white/35 hover:text-white/60 hover:border-white/15 transition-all duration-200">
                  {viewMode === 'table' ? <Grid size={14} /> : <List size={14} />}
                </button>
                <button onClick={loadOrders} className="p-2 rounded-lg border border-white/[0.07] text-white/35 hover:text-white/60 transition-all duration-200">
                  <RefreshCw size={14} />
                </button>
                <button onClick={exportCsv} className="btn-press flex items-center gap-2 px-4 py-2 rounded-lg border border-white/[0.07] text-white/35 hover:text-white/55 text-xs font-medium transition-all duration-200">
                  <Download size={13} /> Export CSV
                </button>
              </div>
            </div>

            {/* Filters */}
            <div className="flex gap-3 mb-6 flex-wrap">
              <div className="flex-1 min-w-48 relative">
                <Search size={13} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/20" />
                <input
                  value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                  placeholder="Search by name, phone, order ID…"
                  className="field text-sm" style={{ paddingLeft: 36 }}
                />
              </div>
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
                className="field text-sm" style={{ maxWidth: 200 }}>
                <option value="">All Statuses</option>
                {Object.keys(STATUS_CONFIG).map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            {/* Table view */}
            {viewMode === 'table' && (
              <div className="bg-[#0a0a0a] border border-white/[0.06] rounded-2xl overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-white/25 text-[10px] uppercase tracking-[0.12em] border-b border-white/[0.06]">
                      <th className="p-4 text-left w-8">
                        <input type="checkbox" checked={selectedOrders.size === displayedOrders.length && displayedOrders.length > 0}
                          onChange={selectAll} className="cursor-pointer" />
                      </th>
                      {['Order ID', 'Customer', 'Details', 'Amount', 'Status', ''].map((h, i) => (
                        <th key={i} className={`p-4 font-medium ${i === 5 ? 'text-right' : 'text-left'}`}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.04]">
                    {displayedOrders.map(o => {
                      const sc = STATUS_CONFIG[o.status] || STATUS_CONFIG['Completed'];
                      const totalPcs = Object.values(o.design?.sizeQuantities || {}).reduce((a, b) => a + b, 0);
                      return (
                        <tr key={o._id} className={`hover:bg-white/[0.015] transition-colors duration-150 ${selectedOrders.has(o._id) ? 'bg-white/[0.025]' : ''}`}>
                          <td className="p-4">
                            <input type="checkbox" checked={selectedOrders.has(o._id)}
                              onChange={() => toggleSelectOrder(o._id)} className="cursor-pointer" />
                          </td>
                          <td className="p-4 font-mono text-white/40 text-xs tracking-wider">{o.orderId}</td>
                          <td className="p-4">
                            <div className="text-white/80 font-medium text-sm">{o.customer?.name}</div>
                            <div className="text-white/25 text-xs mt-0.5">{o.customer?.phone}</div>
                          </td>
                          <td className="p-4">
                            <div className="text-white/50 text-xs capitalize">{o.design?.material} · {o.design?.color}</div>
                            <div className="text-white/25 text-xs">{totalPcs} pcs · {o.customer?.deliveryMethod}</div>
                          </td>
                          <td className="p-4 text-emerald-400 font-bold tabular-nums text-sm">{formatRs(o.pricing?.total)}</td>
                          <td className="p-4">
                            <div className={`status-badge border ${sc.color} ${sc.bg} ${sc.border}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />{o.status}
                            </div>
                          </td>
                          <td className="p-4 text-right">
                            <button onClick={() => { setSelectedOrder(o); setNotesInput(o.notes || ''); }}
                              className="btn-press text-[11px] text-white/30 hover:text-white/65 font-medium transition-all duration-150 px-3 py-1.5 rounded-lg border border-transparent hover:border-white/[0.1] hover:bg-white/[0.04]">
                              View →
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {displayedOrders.length === 0 && <div className="py-16 text-center text-white/15 text-sm">No orders match your filters.</div>}
              </div>
            )}

            {/* Card view */}
            {viewMode === 'cards' && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {displayedOrders.map(o => {
                  const sc = STATUS_CONFIG[o.status] || STATUS_CONFIG['Completed'];
                  const totalPcs = Object.values(o.design?.sizeQuantities || {}).reduce((a, b) => a + b, 0);
                  return (
                    <div key={o._id} className="bg-[#0a0a0a] border border-white/[0.06] rounded-2xl p-5 hover:border-white/[0.12] transition-all duration-200 cursor-pointer"
                      onClick={() => { setSelectedOrder(o); setNotesInput(o.notes || ''); }}>
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <p className="font-mono text-white/35 text-xs">{o.orderId}</p>
                          <p className="text-white font-semibold text-sm mt-0.5">{o.customer?.name}</p>
                        </div>
                        <div className={`status-badge border ${sc.color} ${sc.bg} ${sc.border}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                          {o.status.split(' ').slice(0, 2).join(' ')}
                        </div>
                      </div>
                      <div className="text-white/35 text-xs space-y-1 mb-4">
                        <p>{o.customer?.phone}</p>
                        <p className="capitalize">{o.design?.material} · {o.design?.color} · {totalPcs} pcs</p>
                        <p>{o.customer?.deliveryMethod}</p>
                      </div>
                      <div className="flex justify-between items-center pt-3 border-t border-white/[0.06]">
                        <span className="text-emerald-400 font-bold tabular-nums">{formatRs(o.pricing?.total)}</span>
                        <span className="text-white/20 text-xs">{new Date(o.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-4 flex items-center justify-between text-white/20 text-xs">
              <span>{displayedOrders.length} of {orders.length} orders</span>
              <span>Total shown: {formatRs(displayedOrders.reduce((s, o) => s + (o.pricing?.total || 0), 0))}</span>
            </div>
          </>
        )}

        {/* ── PRODUCTION TAB ── */}
        {activeTab === 'production' && (
          <>
            <h2 className="display text-5xl mb-8">PRODUCTION QUEUE</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              {[
                { label: 'Awaiting Payment', status: 'Awaiting WhatsApp Slip', color: 'amber' },
                { label: 'Paid · Ready to Print', status: 'Paid', color: 'blue' },
                { label: 'In Production', status: 'In Production', color: 'purple' },
              ].map(col => {
                const colOrders = orders.filter(o => o.status === col.status);
                const colorMap = { amber: 'text-amber-400 border-amber-400/20', blue: 'text-blue-400 border-blue-400/20', purple: 'text-purple-400 border-purple-400/20' };
                return (
                  <div key={col.status} className="bg-[#0a0a0a] border border-white/[0.06] rounded-2xl p-5">
                    <div className="flex justify-between items-center mb-4">
                      <p className={`text-xs font-bold uppercase tracking-wider ${col.color === 'amber' ? 'text-amber-400' : col.color === 'blue' ? 'text-blue-400' : 'text-purple-400'}`}>{col.label}</p>
                      <span className={`text-lg font-black ${col.color === 'amber' ? 'text-amber-400' : col.color === 'blue' ? 'text-blue-400' : 'text-purple-400'}`}>{colOrders.length}</span>
                    </div>
                    <div className="space-y-2">
                      {colOrders.slice(0, 8).map(o => {
                        const totalPcs = Object.values(o.design?.sizeQuantities || {}).reduce((a, b) => a + b, 0);
                        return (
                          <div key={o._id} onClick={() => { setSelectedOrder(o); setNotesInput(o.notes || ''); setActiveTab('orders'); }}
                            className="p-3 bg-white/[0.02] rounded-xl border border-white/[0.05] hover:border-white/[0.12] cursor-pointer transition-all duration-150">
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="font-mono text-white/35 text-[10px]">{o.orderId}</p>
                                <p className="text-white/70 text-xs font-medium mt-0.5">{o.customer?.name}</p>
                              </div>
                              <span className="text-white/30 text-[10px]">{totalPcs}pc</span>
                            </div>
                            <div className="mt-2 flex gap-1 flex-wrap">
                              {Object.entries(o.design?.sizeQuantities || {}).filter(([, q]) => q > 0).map(([sz, q]) => (
                                <span key={sz} className="text-[9px] px-1.5 py-0.5 rounded bg-white/[0.06] text-white/40">{sz}:{q}</span>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                      {colOrders.length > 8 && <p className="text-white/20 text-xs text-center pt-1">+{colOrders.length - 8} more</p>}
                      {colOrders.length === 0 && <p className="text-white/15 text-xs text-center py-4">Empty</p>}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Ready for pickup */}
            <div className="bg-[#0a0a0a] border border-emerald-400/[0.15] rounded-2xl p-6">
              <p className="text-emerald-400 text-xs font-bold uppercase tracking-wider mb-4">Ready for Collection / Delivery</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {orders.filter(o => o.status === 'Ready').map(o => (
                  <div key={o._id} className="p-3 bg-emerald-400/[0.04] rounded-xl border border-emerald-400/[0.12]">
                    <p className="font-mono text-white/30 text-[10px]">{o.orderId}</p>
                    <p className="text-white/70 text-xs font-medium mt-0.5">{o.customer?.name}</p>
                    <p className="text-white/30 text-[10px] mt-1 capitalize">{o.customer?.deliveryMethod}</p>
                    <button onClick={() => sendWhatsApp(o)}
                      className="mt-2 flex items-center gap-1 text-[10px] text-[#25D366] font-semibold">
                      <MessageCircle size={10} /> Notify
                    </button>
                  </div>
                ))}
                {orders.filter(o => o.status === 'Ready').length === 0 && <p className="text-white/15 text-xs col-span-4 py-4 text-center">No orders ready yet</p>}
              </div>
            </div>
          </>
        )}

        {/* ── ANALYTICS TAB ── */}
        {activeTab === 'analytics' && (
          <>
            <h2 className="display text-5xl mb-8">ANALYTICS</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
              {[
                { label: 'Total Orders', value: orders.length, accent: false },
                { label: 'Revenue', value: formatRs(totalRevenue), accent: true },
                { label: 'In Progress', value: orders.filter(o => !['Completed', 'Ready', 'Cancelled'].includes(o.status)).length, accent: false },
                { label: 'Completed', value: orders.filter(o => o.status === 'Completed').length, accent: false },
              ].map((s, i) => (
                <div key={i} className="bg-[#0a0a0a] border border-white/[0.06] rounded-2xl p-6">
                  <p className="text-white/25 text-[10px] uppercase tracking-[0.14em] mb-3">{s.label}</p>
                  <p className={`display text-4xl ${s.accent ? 'text-emerald-400' : 'text-white'}`}>{s.value}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div className="bg-[#0a0a0a] border border-white/[0.06] rounded-2xl p-6">
                <h3 className="text-white font-semibold text-sm mb-6">Status Breakdown</h3>
                <div className="space-y-5">
                  {Object.keys(STATUS_CONFIG).map(status => {
                    const count = orders.filter(o => o.status === status).length;
                    const pct = orders.length > 0 ? (count / orders.length) * 100 : 0;
                    const sc = STATUS_CONFIG[status];
                    return (
                      <div key={status}>
                        <div className="flex justify-between text-sm mb-2">
                          <span className="text-white/50">{status}</span>
                          <span className="text-white/25 text-xs tabular-nums">{count} ({pct.toFixed(0)}%)</span>
                        </div>
                        <div className="w-full bg-white/[0.04] rounded-full h-1 overflow-hidden">
                          <div className={`h-full rounded-full transition-all duration-700 ${sc.dot.includes('animate') ? 'bg-purple-400' : sc.dot.replace(' animate-pulse', '')}`}
                            style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-[#0a0a0a] border border-white/[0.06] rounded-2xl p-6">
                <h3 className="text-white font-semibold text-sm mb-6">Material & Color Distribution</h3>
                <div className="mb-4">
                  <p className="text-white/30 text-xs uppercase tracking-wider mb-3">By Material</p>
                  {['budget', 'corporate', 'premium'].map(mat => {
                    const count = orders.filter(o => o.design?.material === mat).length;
                    const pct = orders.length > 0 ? (count / orders.length) * 100 : 0;
                    return (
                      <div key={mat} className="mb-3">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-white/50 capitalize">{mat}</span>
                          <span className="text-white/25">{count}</span>
                        </div>
                        <div className="h-1 bg-white/[0.04] rounded-full overflow-hidden">
                          <div className="h-full bg-indigo-400 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-5 pt-5 border-t border-white/[0.06]">
                  <p className="text-white/30 text-xs uppercase tracking-wider mb-3">Top Colors</p>
                  <div className="flex flex-wrap gap-2">
                    {SHIRT_COLORS.map(c => {
                      const count = orders.filter(o => (o.design?.color || '').toLowerCase().includes(c.name.toLowerCase().split(' ')[1] || c.name.toLowerCase())).length;
                      return count > 0 ? (
                        <div key={c.hex} className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.07]">
                          <div style={{ width: 10, height: 10, borderRadius: '50%', background: c.hex, border: `1px solid ${c.stroke}` }} />
                          <span className="text-white/50 text-xs">{c.name.split(' ')[1] || c.name}</span>
                          <span className="text-white/25 text-xs">{count}</span>
                        </div>
                      ) : null;
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Revenue by month — simple */}
            <div className="bg-[#0a0a0a] border border-white/[0.06] rounded-2xl p-6">
              <h3 className="text-white font-semibold text-sm mb-6">Recent Orders</h3>
              <div className="space-y-2">
                {orders.slice(0, 5).map(o => (
                  <div key={o._id} className="flex items-center gap-4 py-2 border-b border-white/[0.04]">
                    <span className="font-mono text-white/30 text-xs w-24">{o.orderId}</span>
                    <span className="text-white/60 text-sm flex-1">{o.customer?.name}</span>
                    <span className="text-emerald-400 text-sm font-bold tabular-nums">{formatRs(o.pricing?.total)}</span>
                    <span className="text-white/20 text-xs">{new Date(o.createdAt).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ── SETTINGS TAB ── */}
        {activeTab === 'settings' && (
          <>
            <h2 className="display text-5xl mb-8">SETTINGS</h2>
            <form onSubmit={handleSettingsUpdate} className="max-w-2xl space-y-5">
              <div className="bg-[#0a0a0a] border border-white/[0.06] rounded-2xl p-6">
                <h3 className="text-white font-semibold text-sm mb-5 pb-4 border-b border-white/[0.06]">Base Pricing (LKR / shirt)</h3>
                <div className="grid grid-cols-3 gap-4">
                  {Object.keys(settings.basePrices || {}).map(m => (
                    <div key={m}>
                      <label className="text-white/25 text-[10px] uppercase tracking-[0.12em] block mb-2 capitalize">{m}</label>
                      <input name={m} type="number" min="1" defaultValue={settings.basePrices[m]} className="field" />
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-[#0a0a0a] border border-white/[0.06] rounded-2xl p-6">
                <h3 className="text-white font-semibold text-sm mb-5 pb-4 border-b border-white/[0.06]">Print Zone Fees (LKR)</h3>
                <div className="grid grid-cols-2 gap-4">
                  {['front', 'back', 'left', 'right'].map(view => (
                    <div key={view}>
                      <label className="text-white/25 text-[10px] uppercase tracking-[0.12em] block mb-2 capitalize">{view}</label>
                      <input name={`pf_${view}`} type="number" defaultValue={settings.printFees?.[view] || 600} className="field" />
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-[#0a0a0a] border border-white/[0.06] rounded-2xl p-6">
                <h3 className="text-white font-semibold text-sm mb-5 pb-4 border-b border-white/[0.06]">Discount Tiers</h3>
                <div className="grid grid-cols-2 gap-6">
                  {(settings.discountTiers || [{ minQty: 15, discountPercent: 5 }, { minQty: 50, discountPercent: 10 }]).map((tier, i) => (
                    <div key={i} className="space-y-3">
                      <p className="text-white/35 text-xs font-semibold">Tier {i + 1}</p>
                      <div>
                        <label className="text-white/25 text-[10px] uppercase tracking-[0.12em] block mb-2">Min Quantity</label>
                        <input name={`disc${i+1}_qty`} type="number" defaultValue={tier.minQty} className="field" />
                      </div>
                      <div>
                        <label className="text-white/25 text-[10px] uppercase tracking-[0.12em] block mb-2">Discount %</label>
                        <input name={`disc${i+1}_pct`} type="number" defaultValue={tier.discountPercent} className="field" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-[#0a0a0a] border border-white/[0.06] rounded-2xl p-6">
                <h3 className="text-white font-semibold text-sm mb-5 pb-4 border-b border-white/[0.06]">Logistics & Contact</h3>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  {[
                    ['rushFee', 'Rush Fee (LKR)', settings.rushFee],
                    ['deliveryFee', 'Courier Fee (LKR)', settings.deliveryFee],
                  ].map(([name, label, val]) => (
                    <div key={name}>
                      <label className="text-white/25 text-[10px] uppercase tracking-[0.12em] block mb-2">{label}</label>
                      <input name={name} type="number" defaultValue={val} className="field" />
                    </div>
                  ))}
                </div>
                <div className="mb-4">
                  <label className="text-white/25 text-[10px] uppercase tracking-[0.12em] block mb-2">WhatsApp Number</label>
                  <input name="whatsappNumber" defaultValue={settings.whatsappNumber} className="field" />
                </div>
                <div>
                  <label className="text-white/25 text-[10px] uppercase tracking-[0.12em] block mb-2">Bank Details</label>
                  <textarea name="bankDetails" defaultValue={settings.bankDetails} rows={4} className="field resize-none" />
                </div>
              </div>

              <button type="submit" className="btn-press bg-white text-black px-8 py-3.5 rounded-xl font-bold text-sm hover:bg-white/90 transition-all duration-200">
                Save Settings →
              </button>
            </form>
          </>
        )}
      </main>

      {/* ORDER DETAIL MODAL */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xl z-50 flex items-start justify-center p-6 overflow-auto"
          onClick={e => { if (e.target === e.currentTarget) setSelectedOrder(null); }}>
          <div className="bg-[#0f0f0f] border border-white/[0.08] rounded-3xl w-full max-w-4xl mt-8 overflow-hidden shadow-[0_40px_80px_rgba(0,0,0,0.6)]">
            <div className="flex justify-between items-center p-6 border-b border-white/[0.06]">
              <div>
                <h3 className="display text-3xl">ORDER {selectedOrder.orderId}</h3>
                <p className="text-white/30 text-sm mt-1">{selectedOrder.customer?.name} · {selectedOrder.customer?.phone}</p>
              </div>
              <div className="flex items-center gap-3">
                <button onClick={() => sendWhatsApp(selectedOrder)}
                  className="btn-press flex items-center gap-2 px-3 py-2 rounded-xl bg-[#25D366]/10 border border-[#25D366]/25 text-[#25D366] text-xs font-semibold hover:bg-[#25D366]/20 transition-all duration-150">
                  <MessageCircle size={13} /> WhatsApp
                </button>
                <button onClick={() => deleteOrder(selectedOrder._id)}
                  className="btn-press p-2.5 rounded-xl bg-red-500/[0.08] border border-red-500/[0.18] text-red-400 hover:bg-red-500/15 transition-all duration-150">
                  <Trash2 size={14} />
                </button>
                <button onClick={() => setSelectedOrder(null)} className="btn-press p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] text-white/40 hover:text-white transition-all duration-150">
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6 overflow-auto max-h-[75vh] panel-scroll">
              {/* Order info grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  ['Material', selectedOrder.design?.material || '—'],
                  ['Color', selectedOrder.design?.color || '—'],
                  ['Delivery', selectedOrder.customer?.deliveryMethod || '—'],
                  ['Total', formatRs(selectedOrder.pricing?.total)],
                ].map(([label, val]) => (
                  <div key={label} className="bg-white/[0.03] rounded-xl p-4 border border-white/[0.06]">
                    <p className="text-white/25 text-[10px] uppercase tracking-wider mb-1">{label}</p>
                    <p className="text-white/70 text-sm font-semibold capitalize">{val}</p>
                  </div>
                ))}
              </div>

              {/* Size breakdown */}
              <div>
                <p className="text-white/25 text-[10px] uppercase tracking-[0.14em] mb-3">Size Breakdown</p>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(selectedOrder.design?.sizeQuantities || selectedOrder.design?.config?.sizeQuantities || {}).map(([s, q]) => (
                    <div key={s} className={`px-4 py-2 rounded-xl border text-sm font-bold ${Number(q) > 0 ? 'border-white/20 text-white bg-white/[0.06]' : 'border-white/[0.04] text-white/15'}`}>
                      {s}: {q}
                    </div>
                  ))}
                </div>
              </div>

              {/* Address */}
              {selectedOrder.customer?.address && selectedOrder.customer?.address !== 'Store Pickup' && (
                <div>
                  <p className="text-white/25 text-[10px] uppercase tracking-[0.14em] mb-2">Delivery Address</p>
                  <p className="text-white/50 text-sm bg-white/[0.03] rounded-xl p-4 border border-white/[0.06]">{selectedOrder.customer.address}</p>
                </div>
              )}

              {/* Notes */}
              <div>
                <p className="text-white/25 text-[10px] uppercase tracking-[0.14em] mb-2">Internal Notes</p>
                <textarea
                  value={notesInput}
                  onChange={e => setNotesInput(e.target.value)}
                  rows={2}
                  placeholder="Add internal notes (not visible to customer)…"
                  className="field resize-none text-sm mb-2"
                />
                <button onClick={() => saveNote(selectedOrder._id, notesInput)} disabled={isSavingNote}
                  className="btn-press px-4 py-2 rounded-lg bg-white/[0.06] border border-white/[0.1] text-white/50 text-xs font-semibold hover:text-white/75 transition-all duration-150 disabled:opacity-40">
                  {isSavingNote ? 'Saving…' : 'Save Note'}
                </button>
              </div>

              {/* Status update */}
              <div>
                <p className="text-white/25 text-[10px] uppercase tracking-[0.14em] mb-3">Update Status</p>
                <div className="flex flex-wrap gap-2">
                  {Object.keys(STATUS_CONFIG).map(status => {
                    const sc = STATUS_CONFIG[status];
                    const isActive = selectedOrder.status === status;
                    return (
                      <button key={status}
                        onClick={() => { updateStatus(selectedOrder._id, status); setSelectedOrder({ ...selectedOrder, status }); }}
                        className={`btn-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-semibold transition-all duration-150 ${isActive ? `${sc.color} ${sc.bg} ${sc.border}` : 'text-white/30 border-white/[0.07] hover:border-white/15 hover:bg-white/[0.04]'}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${isActive ? sc.dot : 'bg-white/20'}`} />{status}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Canvas preview */}
              <div>
                <p className="text-white/25 text-[10px] uppercase tracking-[0.14em] mb-3">Canvas Preview</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {['front', 'back', 'left', 'right'].map(view => {
                    const area = PRINT_AREAS[view];
                    const projectData = selectedOrder.design?.projectJsonData || selectedOrder.design;
                    const vNodes = projectData?.nodes?.[view] || [];
                    const colorHex = selectedOrder.design?.config?.color?.hex || '#ffffff';
                    const colorStroke = selectedOrder.design?.config?.color?.stroke || '#e5e7eb';
                    return (
                      <div key={view} className="bg-[#0a0a0a] border border-white/[0.06] rounded-xl p-4">
                        <p className="text-white/25 text-[10px] uppercase tracking-[0.12em] mb-3">{area.label}</p>
                        <div className="w-full aspect-square bg-white/[0.02] rounded-xl overflow-hidden relative flex items-center justify-center">
                          <div className="absolute inset-0 flex items-center justify-center p-4">
                            <TShirtBackground color={colorHex} stroke={colorStroke} view={view} />
                          </div>
                          {vNodes.length > 0 ? (
                            <div className="relative z-10">
                              <Stage width={area.width * 0.4} height={area.height * 0.4} scaleX={0.4} scaleY={0.4}>
                                <Layer>
                                  {vNodes.map(n => n.type === 'text'
                                    ? <Text key={n.id} {...n} />
                                    : <KonvaImageNode key={n.id} node={n} isReadOnly isSelected={false} onSelect={() => {}} onChange={() => {}} />
                                  )}
                                </Layer>
                              </Stage>
                            </div>
                          ) : (
                            <span className="relative z-10 text-white/12 text-[10px] uppercase tracking-wider">Empty</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="text-white/15 text-xs">
                Order placed: {new Date(selectedOrder.createdAt).toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────
// APP
// ─────────────────────────────────────────────────────────────
export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/design" element={<DesignLab />} />
            <Route path="/checkout" element={<CheckoutView />} />
            <Route path="/admin" element={<AdminLayout />} />
          </Routes>
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}