export const fetchResources = {
  async json(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Could not load ${url}: ${response.status}`);
    return response.json();
  },
  async image(url) {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.src = url.href;
    await image.decode();
    return image;
  },
};
