/** Resolves once the page has been painted: in the second animation frame from now, as the first one runs before its own paint. */
export const nextPaint = async (): Promise<void> => {
  const waitTwoFrames = (resolve: () => void): void => {
    requestAnimationFrame((): void => {
      requestAnimationFrame(resolve);
    });
  };

  return new Promise(waitTwoFrames);
};
