/*
 *  my implementation is different that it uses hashmap
 *  which is faster because when fetching pages it doesnt have to 
 *  loop through entire array to find correct page
 *  so my fetching is O(1) whole this is O(n)
 *
 */


import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';

function App() {
	const canvasRef = useRef(null);
	const pagesRef = useRef([]); // Store all rendered page data
	const [currentPage, setCurrentPage] = useState(1);
	const [numPages, setNumPages] = useState(0);
	const [loading, setLoading] = useState(true);

	// Load all pages once on mount
	useEffect(() => {
		let cancelled = false;
		pdfjsLib.GlobalWorkerOptions.workerSrc =
			`${window.location.origin}/pdf.worker.min.mjs`;

		const loadingTask = pdfjsLib.getDocument('/sample.pdf');
		loadingTask.promise.then(async (pdf) => {
			if (cancelled) return;
			setNumPages(pdf.numPages);

			// Render all pages to offscreen canvases
			const pagePromises = [];
			for (let i = 1; i <= pdf.numPages; i++) {
				pagePromises.push(
					pdf.getPage(i).then(page => {
						const viewport = page.getViewport({ scale: 1 });
						const scale = 600 / viewport.width;
						const scaledViewport = page.getViewport({ scale });

						// Create offscreen canvas with proper dimensions
						const offscreenCanvas = document.createElement('canvas');
						offscreenCanvas.width = scaledViewport.width;  // Use scaled width
						offscreenCanvas.height = scaledViewport.height; // Use scaled height
						const context = offscreenCanvas.getContext('2d');

						return page.render({
							canvasContext: context,
							viewport: scaledViewport,
						}).promise.then(() => {
							return {
								pageNumber: i,
								canvas: offscreenCanvas,
								width: scaledViewport.width,
								height: scaledViewport.height
							};
						});
					})
				);
			}

			const renderedPages = await Promise.all(pagePromises);
			if (cancelled) return;

			pagesRef.current = renderedPages;
			setLoading(false);
		});

		return () => {
			cancelled = true;
		};
	}, []);

	// Display the current page
	useEffect(() => {
		if (loading || !pagesRef.current.length) return;

		const pageData = pagesRef.current.find(p => p.pageNumber === currentPage);
		if (pageData && canvasRef.current) {
			const context = canvasRef.current.getContext('2d');
			// Set canvas dimensions to match the page
			canvasRef.current.width = pageData.width;
			canvasRef.current.height = pageData.height;

			// Copy from offscreen canvas to visible canvas
			context.drawImage(pageData.canvas, 0, 0);
		}
	}, [currentPage, loading]);

	return (
		<>
			{loading && <div>Loading PDF...</div>}
			<canvas
				ref={canvasRef}
				style={{ backgroundColor: 'red' }}
			/>
			<div>
				<button
					onClick={() => setCurrentPage(prev => prev - 1)}
					disabled={currentPage <= 1 || loading}
				>
					Prev
				</button>
				<span>Page {currentPage} of {numPages}</span>
				<button
					onClick={() => setCurrentPage(prev => prev + 1)}
					disabled={currentPage >= numPages || loading}
				>
					Next
				</button>
			</div>
		</>
	);
}

export default App;
