import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';

function App() {
	const canvasRef = useRef(null);
	const [currentPage, setCurrentPage] = useState(1);
	const [numPages, setNumPages] = useState(0);
	const [allPages, setAllPages] = useState({});
	const [annotations, setAnnotations] = useState({});
	const resolvedRef = useRef(false);
	const annotationsRef = useRef(annotations);
	const hasUnsavedChanges = useRef(false);

	// Keep annotationsRef in sync with annotations state
	useEffect(() => {
		annotationsRef.current = annotations;
		// Mark that there are unsaved changes whenever annotations update
		if (Object.keys(annotations).length > 0) {
			hasUnsavedChanges.current = true;
		}
	}, [annotations]);

	// Load annotations from localStorage on mount
	useEffect(() => {
		const savedAnnotations = localStorage.getItem('pdfAnnotations');
		if (savedAnnotations) {
			try {
				setAnnotations(JSON.parse(savedAnnotations));
			} catch (e) {
				console.error('Failed to load annotations:', e);
			}
		}
	}, []);

	// will prompt the user at browser level to save annotations 
	// will only stop user if there are unsaved annotations
	useEffect(() => {
		const handleBeforeUnload = (e) => {

			if (hasUnsavedChanges.current) {

				e.preventDefault();
				e.returnValue = ''; // Required for Chrome
				return ''; // For older browsers
			}
		};

		window.addEventListener('beforeunload', handleBeforeUnload);

		return () => {
			window.removeEventListener('beforeunload', handleBeforeUnload);
		};
	}, []);

	// Manual save function (optional - for save button)
	const saveAnnotations = () => {
		try {
			localStorage.setItem('pdfAnnotations', JSON.stringify(annotations));
			hasUnsavedChanges.current = false;
			alert('Saved');
		} catch (error) {
			console.error('Failed to save annotations:', error);
			alert('Failed to save annotations');
		}
	};

	useEffect(() => {
		pdfjsLib.GlobalWorkerOptions.workerSrc = `${window.location.origin}/pdf.worker.min.mjs`;

		const loadingTask = pdfjsLib.getDocument('/quran.pdf');

		loadingTask.promise.then(async (pdf) => {
			setNumPages(pdf.numPages);
			const allPagePromises = [];
			for (let i = 1; i <= pdf.numPages; i++) {
				const pagePromise = pdf.getPage(i).then((page) => {
					const offScreenCanvas = document.createElement('canvas');
					const context = offScreenCanvas.getContext('2d');
					let viewport = page.getViewport({ scale: 1 });
					const scale = 600 / viewport.width;
					viewport = page.getViewport({ scale });
					offScreenCanvas.width = viewport.width;
					offScreenCanvas.height = viewport.height;
					return page
						.render({
							canvasContext: context,
							viewport
						})
						.promise.then(() => {
							setAllPages((prev) => ({
								...prev,
								[i]: {
									width: viewport.width,
									height: viewport.height,
									canvas: offScreenCanvas
								}
							}));
						});
				});
				allPagePromises.push(pagePromise);
			}
			await Promise.all(allPagePromises);
			resolvedRef.current = true;
			console.log('All pages rendered');
		});
	}, []);

	useEffect(() => {
		if (!resolvedRef.current) return;

		const canvas = canvasRef.current;
		const ctx = canvas?.getContext('2d');
		
		const page = allPages[currentPage];
		if (!ctx || !page) return;
		
		canvas.width = page.width;
		canvas.height = page.height;
		
		// Draw PDF page
		ctx.drawImage(page.canvas, 0, 0);
		
		// Draw highlights
		const pageAnnotations = annotations[currentPage] || [];
		
		pageAnnotations.forEach(a => {
			ctx.fillStyle = 'rgba(255, 255, 0, 0.35)';
			ctx.fillRect(a.x, a.y, a.width, a.height);
		});

	}, [currentPage, allPages, annotations]);

	const addHighlight = (event) => {
		const canvas = canvasRef.current;
		
		const rect = canvas.getBoundingClientRect();

		let x = event.clientX - rect.left;
		let y = event.clientY - rect.top;

		//click in middle 
		x = x - ( 150/ 2)
		y = y - (40 / 2)
		
		setAnnotations(prev => ({
			...prev,
			[currentPage]: [
				...(prev[currentPage] || []),
				{ x, y, width: 150, height: 40 }
			]
		}));
	};

	return (
		<div>
			<canvas
				onClick={addHighlight}
				ref={canvasRef}
				style={{ backgroundColor: 'red', display: 'block' }}
			/>
			<div style={{ marginTop: 12 }}>
				<button
					onClick={() => setCurrentPage(p => p - 1)}
					disabled={currentPage <= 1}
				>
					Prev
				</button>
				<span style={{ margin: '0 12px' }}>
					Page {currentPage} of {numPages}
				</span>
				<button
					onClick={() => setCurrentPage(p => p + 1)}
					disabled={currentPage >= numPages}
				>
					Next
				</button>
				<button
					onClick={saveAnnotations}
					style={{ marginLeft: 12 }}
				>
					Save Annotations
				</button>
			</div>
		</div>
	);
}

export default App;
