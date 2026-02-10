import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';

function App() {
	const canvasRef = useRef(null);
	const [currentPage, setCurrentPage] = useState(1);
	const [numPages, setNumPages] = useState(0);
	const [allPages, setAllPages] = useState({});
	const resolvedRef = useRef(false);

	useEffect(() => {
		pdfjsLib.GlobalWorkerOptions.workerSrc =
			`${window.location.origin}/pdf.worker.min.mjs`;

		const loadingTask = pdfjsLib.getDocument('/sample.pdf');

		loadingTask.promise.then(async (pdf) => {
			setNumPages(pdf.numPages);

			let allPagePromises = [];

			for (let i = 1; i <= pdf.numPages; i++) {
				const pagePromise = pdf.getPage(i).then((page) => {
					console.log('working on page: ', i);

					const offScreenCanvas = document.createElement('canvas');
					const context = offScreenCanvas.getContext('2d');

					offScreenCanvas.width = 600;
					offScreenCanvas.height = 800;

					let viewport = page.getViewport({ scale: 1 });
					const scale = 600 / viewport.width;
					viewport = page.getViewport({ scale });


					// without return keyword
					// the promose will resolved immediately
					// setting promise.all to resolved even though 
					// shit is running in background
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

			const resolved = await Promise.all(allPagePromises);

			if (resolved) {
				resolvedRef.current = true;
				console.log('all promises have been resolved', allPagePromises);
			}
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
		ctx.drawImage(page.canvas, 0, 0);

	}, [currentPage, allPages]);

	return (
		<>
			<canvas
				ref={canvasRef}
				style={{ backgroundColor: 'red' }}
			/>

			<div>
				<button
					onClick={() => setCurrentPage((prev) => prev - 1)}
					disabled={currentPage <= 1}
				>
					Prev
				</button>

				<span>
					Page {currentPage} of {numPages}
				</span>

				<button
					onClick={() => setCurrentPage((prev) => prev + 1)}
					disabled={currentPage >= numPages}
				>
					Next
				</button>
			</div>
		</>
	);
}

export default App;
