const productImageMap = {
  "UltraTech Cement": "/images/ultratech-cement.jpg",
  "Chettinad Cement": "/images/chettinad.jpg",
  "Ramco Cement": "/images/ramco.jpg",
  "Aditya Steel": "/images/steel.jpg",
  "TMT Steel Bar 12mm": "/images/tmt-steel.jpg",
  "Floor Tiles": "/images/floor-tiles.jpg",
  "Interior Wall Paint": "/images/wall-paint.jpg",
  "Flush Door": "/images/flush-door.jpg",
  "Wall Putty": "/images/wall-putty.jpg",
  "Electrical Wire": "/images/electrical-wire.jpg",
  "PVC Pipe": "/images/pvc-pipe.jpg",
};

export function fallbackProductImage(product) {
  const name = product?.product_name || product?.name || "";
  return productImageMap[name] || "";
}

export function productImageCandidates(product) {
  const values = [];
  const gallery = product?.gallery_images ?? product?.images;
  if (Array.isArray(gallery)) {
    for (const item of gallery) {
      const url = typeof item === "string" ? item : item?.image_url;
      if (typeof url === "string" && url.trim()) values.push(url.trim());
    }
  } else if (typeof gallery === "string" && gallery.trim()) {
    try {
      const parsed = JSON.parse(gallery);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          const url = typeof item === "string" ? item : item?.image_url;
          if (typeof url === "string" && url.trim()) values.push(url.trim());
        }
      }
    } catch {
      values.push(...gallery.split(/\s*,\s*/).filter(Boolean));
    }
  }
  if (typeof product?.image_url === "string" && product.image_url.trim()) {
    values.unshift(product.image_url.trim());
  }
  const fallback = fallbackProductImage(product);
  if (fallback) values.push(fallback);
  return [...new Set(values)];
}
