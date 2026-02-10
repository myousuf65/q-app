import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';

// Inject global styles
const style = document.createElement('style');
style.textContent = `
  @import url('https://fonts.googleapis.com/css2?family=Crimson+Pro:ital,wght@0,300;0,400;1,300&family=DM+Sans:wght@300;400;500&display=swap');

  :root {
    --ink: #1a1612;
    --parchment: #f5f0e8;
    --gold: #c9a84c;
    --gold-light: #e8d49a;
    --dust: #d4c9b0;
    --smoke: #8a7f72;
    --paper: #faf7f2;
    --shadow: rgba(26, 22, 18, 0.15);
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }

  html, body {
    height: 100%;
    background: var(--parchment);
    touch-action: pan-x pan-y;
  }

  body {
    touch-action: pan-x pan-y;
    -ms-touch-action: pan-x pan-y;
  }

  #root {
    min-height: 100vh;
    font-family: 'DM Sans', sans-serif;
  }

  .pdf-app {
    display: flex;
    flex-direction: column;
    min-height: 100vh;
    background: var(--parchment);
  }

  /* ── Header ── */
  .header {
    position: sticky;
    top: 0;
    z-index: 100;
    background: var(--ink);
    padding: 0 24px;
    height: 56px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    box-shadow: 0 2px 20px rgba(0,0,0,0.4);
  }

  .header-left {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .header-brand {
    font-family: 'Crimson Pro', serif;
    font-size: 20px;
    font-weight: 300;
    color: var(--gold-light);
    letter-spacing: 0.08em;
    white-space: nowrap;
  }

  .header-brand span {
    color: var(--gold);
    font-style: italic;
  }

  /* ── Hamburger button ── */
  .hamburger-btn {
    width: 34px;
    height: 34px;
    border-radius: 6px;
    border: 1px solid rgba(201, 168, 76, 0.3);
    background: rgba(201, 168, 76, 0.1);
    color: var(--gold-light);
    cursor: pointer;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    transition: all 0.18s ease;
    flex-shrink: 0;
  }

  .hamburger-btn:hover {
    background: rgba(201, 168, 76, 0.22);
    border-color: var(--gold);
    color: var(--gold);
  }

  .hamburger-btn.active {
    background: rgba(201, 168, 76, 0.2);
    border-color: var(--gold);
  }

  .ham-line {
    width: 14px;
    height: 1.5px;
    background: currentColor;
    border-radius: 2px;
    transition: all 0.22s ease;
    transform-origin: center;
  }

  .hamburger-btn.active .ham-line:nth-child(1) {
    transform: translateY(5.5px) rotate(45deg);
  }
  .hamburger-btn.active .ham-line:nth-child(2) {
    opacity: 0;
    transform: scaleX(0);
  }
  .hamburger-btn.active .ham-line:nth-child(3) {
    transform: translateY(-5.5px) rotate(-45deg);
  }

  /* ── Page controls ── */
  .page-controls {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }

  .nav-btn {
    width: 34px;
    height: 34px;
    border-radius: 6px;
    border: 1px solid rgba(201, 168, 76, 0.3);
    background: rgba(201, 168, 76, 0.1);
    color: var(--gold-light);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.18s ease;
    font-size: 14px;
  }

  .nav-btn:hover:not(:disabled) {
    background: rgba(201, 168, 76, 0.22);
    border-color: var(--gold);
    color: var(--gold);
  }

  .nav-btn:disabled {
    opacity: 0.28;
    cursor: not-allowed;
  }

  .page-indicator {
    font-size: 13px;
    color: var(--dust);
    min-width: 80px;
    text-align: center;
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.03em;
  }

  .page-indicator strong {
    color: var(--gold-light);
  }

  /* ── Save button ── */
  .save-btn {
    height: 34px;
    padding: 0 14px;
    border-radius: 6px;
    border: 1px solid rgba(201, 168, 76, 0.45);
    background: transparent;
    color: var(--gold);
    font-family: 'DM Sans', sans-serif;
    font-size: 12px;
    font-weight: 500;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    cursor: pointer;
    transition: all 0.18s ease;
    white-space: nowrap;
  }

  .save-btn:hover {
    background: var(--gold);
    color: var(--ink);
    border-color: var(--gold);
  }

  /* ── Body layout with sidebar ── */
  .body-layout {
    flex: 1;
    display: flex;
    position: relative;
    overflow: hidden;
  }

  /* ── Sidebar ── */
  .sidebar {
    width: 220px;
    flex-shrink: 0;
    background: var(--ink);
    border-right: 1px solid rgba(201, 168, 76, 0.15);
    overflow-y: auto;
    overflow-x: hidden;
    transform: translateX(-100%);
    transition: transform 0.28s cubic-bezier(0.4, 0, 0.2, 1),
                width 0.28s cubic-bezier(0.4, 0, 0.2, 1),
                opacity 0.28s ease;
    opacity: 0;
    pointer-events: none;
    position: absolute;
    top: 0;
    left: 0;
    bottom: 0;
    z-index: 50;
  }

  .sidebar.open {
    transform: translateX(0);
    opacity: 1;
    pointer-events: all;
  }

  /* On wider screens, sidebar pushes content */
  @media (min-width: 640px) {
    .sidebar {
      position: relative;
      top: auto;
      left: auto;
      bottom: auto;
    }

    .sidebar.open {
      width: 220px;
    }

    .sidebar:not(.open) {
      width: 0;
    }
  }

  .sidebar-header {
    padding: 16px 16px 10px;
    border-bottom: 1px solid rgba(201, 168, 76, 0.15);
    position: sticky;
    top: 0;
    background: var(--ink);
    z-index: 1;
  }

  .sidebar-title {
    font-family: 'Crimson Pro', serif;
    font-size: 13px;
    font-weight: 300;
    color: var(--gold);
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .sidebar-subtitle {
    font-size: 10px;
    color: var(--smoke);
    letter-spacing: 0.08em;
    margin-top: 2px;
  }

  .sidebar-list {
    padding: 8px 0;
  }

  .juz-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 9px 16px;
    cursor: pointer;
    transition: background 0.14s ease;
    border-left: 2px solid transparent;
    position: relative;
  }

  .juz-item:hover {
    background: rgba(201, 168, 76, 0.08);
    border-left-color: rgba(201, 168, 76, 0.4);
  }

  .juz-item.active {
    background: rgba(201, 168, 76, 0.14);
    border-left-color: var(--gold);
  }

  .juz-number {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 1px solid rgba(201, 168, 76, 0.3);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 10px;
    font-weight: 500;
    color: var(--smoke);
    flex-shrink: 0;
    transition: all 0.14s ease;
    font-variant-numeric: tabular-nums;
  }

  .juz-item:hover .juz-number,
  .juz-item.active .juz-number {
    border-color: var(--gold);
    color: var(--gold);
    background: rgba(201, 168, 76, 0.1);
  }

  .juz-label {
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  .juz-name {
    font-size: 13px;
    color: var(--dust);
    font-weight: 400;
    transition: color 0.14s ease;
  }

  .juz-item:hover .juz-name,
  .juz-item.active .juz-name {
    color: var(--gold-light);
  }

  .juz-page {
    font-size: 10px;
    color: var(--smoke);
    letter-spacing: 0.03em;
  }

  /* ── Overlay backdrop (mobile) ── */
  .sidebar-backdrop {
    display: none;
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.5);
    z-index: 49;
    opacity: 0;
    transition: opacity 0.28s ease;
  }

  @media (max-width: 639px) {
    .sidebar-backdrop {
      display: block;
    }
    .sidebar-backdrop.visible {
      opacity: 1;
    }
  }

  /* ── Canvas container ── */
  .canvas-wrapper {
    flex: 1;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding: 24px 16px;
    overflow-y: auto;
    overflow-x: hidden;
    min-width: 0;
  }

  .canvas-frame {
    position: relative;
    background: #fff;
    box-shadow:
      0 2px 8px var(--shadow),
      0 12px 40px rgba(26,22,18,0.12),
      0 0 0 1px rgba(201,168,76,0.12);
    border-radius: 2px;
    overflow: hidden;
    max-width: 100%;
  }

  .canvas-frame canvas {
    display: block;
    max-width: 100%;
    height: auto;
    cursor: crosshair;
  }

  /* ── Loading overlay ── */
  .loading-overlay {
    position: absolute;
    inset: 0;
    background: rgba(245, 240, 232, 0.92);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;
    z-index: 10;
  }

  .loading-spinner {
    width: 36px;
    height: 36px;
    border: 2px solid var(--dust);
    border-top-color: var(--gold);
    border-radius: 50%;
    animation: spin 0.9s linear infinite;
  }

  .loading-text {
    font-family: 'Crimson Pro', serif;
    font-size: 16px;
    font-weight: 300;
    color: var(--smoke);
    letter-spacing: 0.05em;
  }

  .loading-progress {
    font-size: 12px;
    color: var(--dust);
  }

  @keyframes spin {
    to { transform: rotate(360deg); }
  }

  /* ── Annotation count badge ── */
  .annotation-badge {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 11px;
    color: var(--smoke);
    padding: 3px 8px;
    border-radius: 20px;
    background: rgba(0,0,0,0.05);
    margin-left: 4px;
  }

  .annotation-badge-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--gold);
  }

  /* ── Hint text ── */
  .hint-bar {
    text-align: center;
    padding: 6px;
    font-size: 11px;
    color: var(--smoke);
    letter-spacing: 0.04em;
    border-top: 1px solid rgba(201,168,76,0.1);
    background: var(--paper);
  }

  /* ── Responsive adjustments ── */
  @media (max-width: 480px) {
    .header { padding: 0 12px; height: 50px; }
    .header-brand { font-size: 16px; }
    .canvas-wrapper { padding: 12px 8px; }
    .page-indicator { min-width: 60px; font-size: 12px; }
  }

  /* ── Save toast ── */
  .toast {
    position: fixed;
    bottom: 24px;
    left: 50%;
    transform: translateX(-50%) translateY(80px);
    background: var(--ink);
    color: var(--gold-light);
    font-size: 13px;
    padding: 10px 20px;
    border-radius: 6px;
    border: 1px solid rgba(201,168,76,0.3);
    box-shadow: 0 8px 24px rgba(0,0,0,0.3);
    transition: transform 0.3s cubic-bezier(0.34,1.56,0.64,1), opacity 0.3s ease;
    opacity: 0;
    pointer-events: none;
    white-space: nowrap;
    z-index: 999;
  }

  .toast.visible {
    transform: translateX(-50%) translateY(0);
    opacity: 1;
  }

  /* Sidebar scrollbar styling */
  .sidebar::-webkit-scrollbar {
    width: 4px;
  }
  .sidebar::-webkit-scrollbar-track {
    background: transparent;
  }
  .sidebar::-webkit-scrollbar-thumb {
    background: rgba(201, 168, 76, 0.2);
    border-radius: 2px;
  }
  .sidebar::-webkit-scrollbar-thumb:hover {
    background: rgba(201, 168, 76, 0.35);
  }
`;
document.head.appendChild(style);

// Prevent pinch zoom via meta tag
const metaViewport = document.querySelector('meta[name=viewport]');
if (metaViewport) {
	metaViewport.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no');
} else {
	const meta = document.createElement('meta');
	meta.name = 'viewport';
	meta.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no';
	document.head.appendChild(meta);
}

const preventZoom = (e) => {
	if (e.ctrlKey || e.metaKey) e.preventDefault();
};
window.addEventListener('wheel', preventZoom, { passive: false });
window.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
window.addEventListener('gesturechange', (e) => e.preventDefault(), { passive: false });

// Juz data: name = juz number, value = starting page
const JUZ_LIST = [
	{ name: 1, value: 3 },
	{ name: 2, value: 22 },
	{ name: 3, value: 40 },
	{ name: 4, value: 58 },
	{ name: 5, value: 76 },
	{ name: 6, value: 94 },
	{ name: 7, value: 112 },
	{ name: 8, value: 130 },
	{ name: 9, value: 148 },
	{ name: 10, value: 166 },
	{ name: 11, value: 184 },
	{ name: 12, value: 202 },
	{ name: 13, value: 220 },
	{ name: 14, value: 238 },
	{ name: 15, value: 256 },
	{ name: 16, value: 274 },
	{ name: 17, value: 292 },
	{ name: 18, value: 310 },
	{ name: 19, value: 328 },
	{ name: 20, value: 346 },
	{ name: 21, value: 364 },
	{ name: 22, value: 382 },
	{ name: 23, value: 399 },
	{ name: 24, value: 417 },
	{ name: 25, value: 436 },
	{ name: 26, value: 454 },
	{ name: 27, value: 472 },
	{ name: 28, value: 490 },
	{ name: 29, value: 510 },
	{ name: 30, value: 530 },
];

// Determine which juz the current page belongs to
function getActiveJuz(page) {
	let active = 1;
	for (let i = 0; i < JUZ_LIST.length; i++) {
		if (page >= JUZ_LIST[i].value) {
			active = JUZ_LIST[i].name;
		}
	}
	return active;
}

function App() {
	const canvasRef = useRef(null);
	const wrapperRef = useRef(null);
	const sidebarRef = useRef(null);
	const [sidebarOpen, setSidebarOpen] = useState(false);
	const [currentPage, setCurrentPage] = useState(1);
	const [numPages, setNumPages] = useState(0);
	const [allPages, setAllPages] = useState({});
	const [annotations, setAnnotations] = useState({});
	const [loadedCount, setLoadedCount] = useState(0);
	const [canvasSize, setCanvasSize] = useState({ width: 600, height: 800 });
	const [toastVisible, setToastVisible] = useState(false);
	const resolvedRef = useRef(false);
	const annotationsRef = useRef(annotations);
	const hasUnsavedChanges = useRef(false);
	const toastTimer = useRef(null);

	const activeJuz = getActiveJuz(currentPage);

	// Scroll active juz into view when sidebar opens
	useEffect(() => {
		if (sidebarOpen && sidebarRef.current) {
			const activeEl = sidebarRef.current.querySelector('.juz-item.active');
			if (activeEl) {
				setTimeout(() => activeEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 120);
			}
		}
	}, [sidebarOpen, activeJuz]);

	// Keep annotationsRef in sync
	useEffect(() => {
		annotationsRef.current = annotations;
		if (Object.keys(annotations).length > 0) {
			hasUnsavedChanges.current = true;
		}
	}, [annotations]);

	// Load annotations from localStorage
	useEffect(() => {
		const saved = localStorage.getItem('pdfAnnotations');
		if (saved) {
			try { setAnnotations(JSON.parse(saved)); } catch (e) { /* ignore */ }
		}
	}, []);

	// Warn before unload
	useEffect(() => {
		const handler = (e) => {
			if (hasUnsavedChanges.current) {
				e.preventDefault();
				e.returnValue = '';
				return '';
			}
		};
		window.addEventListener('beforeunload', handler);
		return () => window.removeEventListener('beforeunload', handler);
	}, []);

	// Compute canvas display size based on wrapper width
	const computeCanvasSize = useCallback(() => {
		if (!wrapperRef.current) return;
		const wrapperW = wrapperRef.current.clientWidth;
		const availW = Math.min(wrapperW - 32, 900);
		const page = allPages[currentPage];
		if (!page) {
			setCanvasSize({ width: availW, height: availW * 1.414 });
			return;
		}
		const scale = availW / page.width;
		setCanvasSize({ width: availW, height: page.height * scale });
	}, [allPages, currentPage]);

	useEffect(() => {
		computeCanvasSize();
	}, [computeCanvasSize]);

	useEffect(() => {
		const observer = new ResizeObserver(computeCanvasSize);
		if (wrapperRef.current) observer.observe(wrapperRef.current);
		return () => observer.disconnect();
	}, [computeCanvasSize]);

	// Load PDF
	useEffect(() => {
		pdfjsLib.GlobalWorkerOptions.workerSrc = `${window.location.origin}/pdf.worker.min.mjs`;
		const loadingTask = pdfjsLib.getDocument('/quran.pdf');

		loadingTask.promise.then(async (pdf) => {
			setNumPages(pdf.numPages);
			const allPagePromises = [];
			for (let i = 1; i <= pdf.numPages; i++) {
				const pagePromise = pdf.getPage(i).then((page) => {
					const offScreen = document.createElement('canvas');
					const ctx = offScreen.getContext('2d');
					let viewport = page.getViewport({ scale: 1 });
					const scale = 600 / viewport.width;
					viewport = page.getViewport({ scale });
					offScreen.width = viewport.width;
					offScreen.height = viewport.height;
					return page.render({ canvasContext: ctx, viewport }).promise.then(() => {
						setAllPages((prev) => ({
							...prev,
							[i]: { width: viewport.width, height: viewport.height, canvas: offScreen }
						}));
						setLoadedCount((c) => c + 1);
					});
				});
				allPagePromises.push(pagePromise);
			}
			await Promise.all(allPagePromises);
			resolvedRef.current = true;
		});
	}, []);

	// Render current page to canvas
	useEffect(() => {
		if (!resolvedRef.current) return;
		const canvas = canvasRef.current;
		const ctx = canvas?.getContext('2d');
		const page = allPages[currentPage];
		if (!ctx || !page) return;

		canvas.width = page.width;
		canvas.height = page.height;

		ctx.drawImage(page.canvas, 0, 0);

		const pageAnnotations = annotations[currentPage] || [];
		pageAnnotations.forEach(a => {
			ctx.fillStyle = 'rgba(201, 168, 76, 0.28)';
			ctx.fillRect(a.x, a.y, a.width, a.height);
			ctx.strokeStyle = 'rgba(201, 168, 76, 0.6)';
			ctx.lineWidth = 1;
			ctx.strokeRect(a.x, a.y, a.width, a.height);
		});
	}, [currentPage, allPages, annotations]);

	const addHighlight = (event) => {
		const canvas = canvasRef.current;
		const rect = canvas.getBoundingClientRect();
		const scaleX = canvas.width / rect.width;
		const scaleY = canvas.height / rect.height;

		let x = (event.clientX - rect.left) * scaleX - 75;
		let y = (event.clientY - rect.top) * scaleY - 20;

		setAnnotations(prev => ({
			...prev,
			[currentPage]: [...(prev[currentPage] || []), { x, y, width: 150, height: 40 }]
		}));
	};

	const showToast = () => {
		clearTimeout(toastTimer.current);
		setToastVisible(true);
		toastTimer.current = setTimeout(() => setToastVisible(false), 2200);
	};

	const saveAnnotations = () => {
		try {
			localStorage.setItem('pdfAnnotations', JSON.stringify(annotations));
			hasUnsavedChanges.current = false;
			showToast();
		} catch {
			alert('Failed to save annotations');
		}
	};

	const handleJuzClick = (page) => {
		setCurrentPage(page);
		// Auto-close sidebar on mobile
		if (window.innerWidth < 640) {
			setSidebarOpen(false);
		}
	};

	const isLoading = loadedCount < numPages || numPages === 0;
	const pageAnnotations = annotations[currentPage] || [];

	const ChevronLeft = () => (
		<svg width="14" height="14" viewBox="0 0 14 14" fill="none">
			<path d="M9 11L5 7L9 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
		</svg>
	);
	const ChevronRight = () => (
		<svg width="14" height="14" viewBox="0 0 14 14" fill="none">
			<path d="M5 3L9 7L5 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
		</svg>
	);
	const SaveIcon = () => (
		<svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ marginRight: 5, flexShrink: 0 }}>
			<path d="M2 1h6.5L10 2.5V10a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V1Z" stroke="currentColor" strokeWidth="1.1" />
			<rect x="3.5" y="6" width="5" height="4" rx="0.5" stroke="currentColor" strokeWidth="1.1" />
			<path d="M4 1v3h4V1" stroke="currentColor" strokeWidth="1.1" />
		</svg>
	);

	return (
		<div className="pdf-app">
			{/* Header */}
			<header className="header">
				<div className="header-left">
					{/* Hamburger */}
					<button
						className={`hamburger-btn${sidebarOpen ? ' active' : ''}`}
						onClick={() => setSidebarOpen(o => !o)}
						title={sidebarOpen ? 'Close navigation' : 'Open navigation'}
						aria-label="Toggle navigation"
					>
						<span className="ham-line" />
						<span className="ham-line" />
						<span className="ham-line" />
					</button>

					<div className="header-brand">
						القرآن <span>الكريم</span>
					</div>
				</div>

				<div className="page-controls">
					<button
						className="nav-btn"
						onClick={() => setCurrentPage(p => p - 1)}
						disabled={currentPage <= 1}
						title="Previous page"
					>
						<ChevronLeft />
					</button>

					<span className="page-indicator">
						<strong>{currentPage}</strong> / {numPages || '…'}
					</span>

					<button
						className="nav-btn"
						onClick={() => setCurrentPage(p => p + 1)}
						disabled={currentPage >= numPages}
						title="Next page"
					>
						<ChevronRight />
					</button>

					{/* {pageAnnotations.length > 0 && ( */}
					{/* 	<div className="annotation-badge"> */}
					{/* 		<div className="annotation-badge-dot" /> */}
					{/* 		{pageAnnotations.length} */}
					{/* 	</div> */}
					{/* )} */}
				</div>

				<button className="save-btn" onClick={saveAnnotations} title="Save annotations">
					<SaveIcon />Save
				</button>
			</header>

			{/* Body: sidebar + canvas */}
			<div className="body-layout">
				{/* Mobile backdrop */}
				<div
					className={`sidebar-backdrop${sidebarOpen ? ' visible' : ''}`}
					onClick={() => setSidebarOpen(false)}
				/>

				{/* Sidebar */}
				<nav
					className={`sidebar${sidebarOpen ? ' open' : ''}`}
					ref={sidebarRef}
					aria-label="Juz navigation"
				>
					<div className="sidebar-header">
						<div className="sidebar-title">الأجزاء</div>
						<div className="sidebar-subtitle">30 Juz · Jump to section</div>
					</div>

					<div className="sidebar-list">
						{JUZ_LIST.map((juz) => (
							<div
								key={juz.name}
								className={`juz-item${activeJuz === juz.name ? ' active' : ''}`}
								onClick={() => handleJuzClick(juz.value)}
								title={`Jump to Juz ${juz.name} — page ${juz.value}`}
							>
								<div className="juz-number">{juz.name}</div>
								<div className="juz-label">
									<span className="juz-name">Juz {juz.name}</span>
									<span className="juz-page">p. {juz.value}</span>
								</div>
							</div>
						))}
					</div>
				</nav>

				{/* Canvas area */}
				<main className="canvas-wrapper" ref={wrapperRef}>
					<div
						className="canvas-frame"
						style={{ width: canvasSize.width }}
					>
						<canvas
							ref={canvasRef}
							onClick={addHighlight}
							style={{
								width: canvasSize.width,
								height: canvasSize.height,
								display: 'block',
							}}
						/>

						{isLoading && (
							<div className="loading-overlay">
								<div className="loading-spinner" />
								<div className="loading-text">Loading Quran…</div>
								{numPages > 0 && (
									<div className="loading-progress">
										{loadedCount} of {numPages} pages
									</div>
								)}
							</div>
						)}
					</div>
				</main>
			</div>

			{/* Hint */}
			<div className="hint-bar">
				Click anywhere on the page to add a highlight annotation
			</div>

			{/* Toast */}
			<div className={`toast ${toastVisible ? 'visible' : ''}`}>
				✓ Annotations saved
			</div>
		</div>
	);
}

export default App;
