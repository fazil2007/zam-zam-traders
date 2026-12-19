
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import "./PostGenerator.css";

const POSTER_DESIGNS = [
  { value: "gold", label: "1. Luxury Gold" },
  { value: "black", label: "2. Royal Black" },
  { value: "white", label: "3. Modern White" },
  { value: "festival", label: "4. Festival Special" },
  { value: "sale", label: "5. Mega Sale" },
  { value: "industrial", label: "6. Industrial" },
  { value: "product", label: "7. Premium Product" },
  { value: "marble", label: "8. Marble Luxury" },
];

function PostGenerator() {
  const canvasRef = useRef(null);

  const [formData, setFormData] = useState({
    category: "Cement",
    productName: "",
    brand: "",
    price: "",
    offer: "",
    postType: "Promotional",
    format: "square",
    template: "gold",
  });

  const [productImage, setProductImage] = useState(null);
  const [caption, setCaption] = useState("");
  const [posterGenerated, setPosterGenerated] = useState(false);

  const handleChange = (e) => {
    setFormData((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));

    setPosterGenerated(false);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image.");
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      alert("Please upload an image smaller than 8 MB.");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setProductImage(reader.result);
      setPosterGenerated(false);
    };

    reader.readAsDataURL(file);
  };

  const generateCaption = () => {
    if (!formData.productName.trim()) {
      alert("Please enter a product name.");
      return;
    }

    const newCaption = `🏪 ZAM ZAM TRADERS

✨ ${formData.postType.toUpperCase()} ✨

${formData.productName}
${formData.brand ? `Brand: ${formData.brand}` : ""}
Category: ${formData.category}

${formData.price ? `Price: ₹${formData.price}` : ""}
${formData.offer ? `Special Offer: ${formData.offer}` : ""}

Looking for quality building materials?
Visit Zam Zam Traders today!

📍 Thuvarankurichy, Trichy Service Road
📞 9944263946 | 9500487920

#ZamZamTraders #BuildingMaterials #${formData.category.replace(
      /\s+/g,
      ""
    )} #Construction #QualityProducts`;

    setCaption(newCaption);
  };

  const wrapText = (ctx, text, maxWidth) => {
    const words = String(text).split(" ");
    const lines = [];
    let line = "";

    words.forEach((word) => {
      const test = line ? `${line} ${word}` : word;

      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    });

    if (line) lines.push(line);

    return lines;
  };

  const drawText = (
    ctx,
    text,
    x,
    y,
    maxWidth,
    fontSize,
    color,
    weight = "bold"
  ) => {
    ctx.font = `${weight} ${fontSize}px Arial`;
    ctx.fillStyle = color;
    ctx.textAlign = "center";

    const lines = wrapText(ctx, text, maxWidth);

    lines.forEach((line, index) => {
      ctx.fillText(line, x, y + index * fontSize * 1.2);
    });

    return y + lines.length * fontSize * 1.2;
  };

  const roundedRect = (ctx, x, y, width, height, radius, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fill();
  };

  const drawProductImage = (ctx, img, x, y, width, height) => {
    if (!img || !img.complete || !img.naturalWidth) return;

    const scale = Math.min(
      width / img.width,
      height / img.height
    );

    const imageWidth = img.width * scale;
    const imageHeight = img.height * scale;

    ctx.drawImage(
      img,
      x + (width - imageWidth) / 2,
      y + (height - imageHeight) / 2,
      imageWidth,
      imageHeight
    );
  };

  const drawBackground = (ctx, width, height, first, second) => {
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, first);
    gradient.addColorStop(1, second);

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  };

  const drawDecoration = (ctx, width, height, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 8;
    ctx.strokeRect(30, 30, width - 60, height - 60);

    ctx.lineWidth = 3;
    ctx.strokeRect(48, 48, width - 96, height - 96);
  };

  const drawHeader = (ctx, width, color) => {
    ctx.textAlign = "center";
    ctx.fillStyle = color;
    ctx.font = "bold 65px Arial";
    ctx.fillText("ZAM ZAM TRADERS", width / 2, 125);

    ctx.fillStyle = "#ffffff";
    ctx.font = "27px Arial";
    ctx.fillText(
      "QUALITY BUILDING MATERIALS",
      width / 2,
      170
    );
  };

  const drawFooter = (ctx, width, height, color) => {
    ctx.textAlign = "center";
    ctx.fillStyle = color;
    ctx.font = "bold 29px Arial";

    ctx.fillText(
      "THUVARANKURICHY • TRICHY SERVICE ROAD",
      width / 2,
      height - 105
    );

    ctx.fillStyle = "#ffffff";
    ctx.font = "30px Arial";

    ctx.fillText(
      "9944263946  |  9500487920",
      width / 2,
      height - 62
    );
  };

  const drawOffer = (ctx, width, y, color) => {
    if (!formData.offer) return;

    roundedRect(
      ctx,
      width * 0.15,
      y,
      width * 0.7,
      65,
      18,
      color
    );

    ctx.fillStyle = "#17130d";
    ctx.font = "bold 30px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
      formData.offer,
      width / 2,
      y + 43,
      width * 0.65
    );
  };

  const drawPoster = async () => {
    if (!formData.productName.trim()) {
      alert("Please enter a product name.");
      return;
    }

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    const dimensions = {
      square: [1080, 1080],
      portrait: [1080, 1350],
      story: [1080, 1920],
    };

    const [width, height] = dimensions[formData.format];

    canvas.width = width;
    canvas.height = height;

    ctx.textBaseline = "alphabetic";

    let img = null;

    if (productImage) {
      img = new Image();

      await new Promise((resolve) => {
        img.onload = resolve;
        img.onerror = resolve;
        img.src = productImage;
      });
    }

    const productY = height * 0.36;
    const imageY = height * 0.43;
    const imageHeight = height * 0.28;
    const priceY = height * 0.79;

    const imageBox = () => {
      roundedRect(
        ctx,
        width * 0.17,
        imageY,
        width * 0.66,
        imageHeight,
        25,
        "#ffffff"
      );

      drawProductImage(
        ctx,
        img,
        width * 0.19,
        imageY + 10,
        width * 0.62,
        imageHeight - 20
      );
    };

    const productTitle = (color) => {
      drawText(
        ctx,
        formData.productName,
        width / 2,
        productY,
        width * 0.85,
        58,
        color
      );
    };

    const brandText = (color) => {
      if (!formData.brand) return;

      ctx.fillStyle = color;
      ctx.font = "bold 34px Arial";
      ctx.textAlign = "center";

      ctx.fillText(
        `BRAND: ${formData.brand}`,
        width / 2,
        height * 0.75
      );
    };

    const priceBox = (background, textColor) => {
      if (!formData.price) return;

      roundedRect(
        ctx,
        width * 0.2,
        priceY - 55,
        width * 0.6,
        90,
        20,
        background
      );

      ctx.fillStyle = textColor;
      ctx.font = "bold 60px Arial";
      ctx.textAlign = "center";

      ctx.fillText(
        `₹${formData.price}`,
        width / 2,
        priceY + 5
      );
    };

    const design = formData.template;

    // 1. LUXURY GOLD
    if (design === "gold") {
      drawBackground(ctx, width, height, "#100e09", "#493516");
      drawDecoration(ctx, width, height, "#e5bd55");
      drawHeader(ctx, width, "#e8ca75");

      drawText(
        ctx,
        "SPECIAL PROMOTION",
        width / 2,
        height * 0.27,
        width * 0.8,
        42,
        "#e8ca75"
      );

      productTitle("#ffffff");
      imageBox();
      brandText("#e8ca75");
      priceBox("#e8ca75", "#17130d");
      drawOffer(ctx, width, height * 0.87, "#e8ca75");
      drawFooter(ctx, width, height, "#e8ca75");
    }

    // 2. ROYAL BLACK
    else if (design === "black") {
      drawBackground(ctx, width, height, "#050505", "#202020");

      ctx.fillStyle = "#d4af37";
      ctx.fillRect(0, 0, width, 220);
      ctx.fillRect(0, height - 180, width, 180);

      drawHeader(ctx, width, "#17130d");

      ctx.fillStyle = "#d4af37";
      ctx.font = "bold 45px Arial";
      ctx.textAlign = "center";
      ctx.fillText("ROYAL COLLECTION", width / 2, height * 0.28);

      productTitle("#ffffff");
      imageBox();
      brandText("#d4af37");
      priceBox("#ffffff", "#17130d");
      drawOffer(ctx, width, height * 0.87, "#d4af37");
      drawFooter(ctx, width, height, "#17130d");
    }

    // 3. MODERN WHITE
    else if (design === "white") {
      drawBackground(ctx, width, height, "#ffffff", "#f3eddf");

      ctx.fillStyle = "#17130d";
      ctx.fillRect(0, 0, width, 230);

      drawHeader(ctx, width, "#e8ca75");

      ctx.fillStyle = "#987321";
      ctx.font = "bold 42px Arial";
      ctx.textAlign = "center";
      ctx.fillText("QUALITY YOU CAN TRUST", width / 2, height * 0.28);

      productTitle("#222222");
      imageBox();
      brandText("#987321");
      priceBox("#17130d", "#e8ca75");
      drawOffer(ctx, width, height * 0.87, "#e8ca75");
      drawFooter(ctx, width, height, "#987321");
    }

    // 4. FESTIVAL SPECIAL
    else if (design === "festival") {
      drawBackground(ctx, width, height, "#831c20", "#ed7627");

      drawDecoration(ctx, width, height, "#ffdc80");

      ctx.fillStyle = "#ffdc80";
      ctx.font = "bold 85px Arial";
      ctx.textAlign = "center";
      ctx.fillText("✦", width / 2, height * 0.23);

      drawHeader(ctx, width, "#ffdc80");

      drawText(
        ctx,
        "FESTIVE SPECIAL",
        width / 2,
        height * 0.29,
        width * 0.85,
        60,
        "#ffffff"
      );

      productTitle("#ffedc2");
      imageBox();
      brandText("#ffffff");
      priceBox("#ffdc80", "#831c20");
      drawOffer(ctx, width, height * 0.87, "#ffdc80");
      drawFooter(ctx, width, height, "#ffdc80");
    }

    // 5. MEGA SALE
    else if (design === "sale") {
      drawBackground(ctx, width, height, "#b20d19", "#f15b20");

      ctx.save();
      ctx.translate(width / 2, height * 0.25);
      ctx.rotate(-0.06);

      ctx.fillStyle = "#ffe23d";
      ctx.fillRect(-400, -65, 800, 120);

      ctx.fillStyle = "#b20d19";
      ctx.font = "bold 85px Arial";
      ctx.textAlign = "center";
      ctx.fillText("MEGA SALE", 0, 20);

      ctx.restore();

      drawHeader(ctx, width, "#ffffff");
      productTitle("#ffffff");
      imageBox();
      brandText("#ffe23d");
      priceBox("#ffe23d", "#b20d19");
      drawOffer(ctx, width, height * 0.87, "#ffffff");
      drawFooter(ctx, width, height, "#ffffff");
    }

    // 6. INDUSTRIAL
    else if (design === "industrial") {
      drawBackground(ctx, width, height, "#20272d", "#52616b");

      for (let y = 250; y < height; y += 100) {
        ctx.strokeStyle = "rgba(255,255,255,0.07)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      ctx.fillStyle = "#f3b82d";
      ctx.fillRect(0, 210, width, 15);

      drawHeader(ctx, width, "#f3b82d");

      drawText(
        ctx,
        "BUILT FOR STRENGTH",
        width / 2,
        height * 0.28,
        width * 0.85,
        47,
        "#f3b82d"
      );

      productTitle("#ffffff");
      imageBox();
      brandText("#f3b82d");
      priceBox("#f3b82d", "#20272d");
      drawOffer(ctx, width, height * 0.87, "#f3b82d");
      drawFooter(ctx, width, height, "#ffffff");
    }

    // 7. PREMIUM PRODUCT
    else if (design === "product") {
      drawBackground(ctx, width, height, "#f7f2e8", "#e5d4af");

      ctx.fillStyle = "#17130d";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(width, 0);
      ctx.lineTo(width, height * 0.28);
      ctx.lineTo(0, height * 0.38);
      ctx.closePath();
      ctx.fill();

      drawHeader(ctx, width, "#e8ca75");

      drawText(
        ctx,
        "FEATURED PRODUCT",
        width / 2,
        height * 0.34,
        width * 0.85,
        45,
        "#987321"
      );

      productTitle("#17130d");
      imageBox();
      brandText("#987321");
      priceBox("#17130d", "#e8ca75");
      drawOffer(ctx, width, height * 0.87, "#17130d");
      drawFooter(ctx, width, height, "#987321");
    }

    // 8. MARBLE LUXURY
    else if (design === "marble") {
      drawBackground(ctx, width, height, "#fffefa", "#e9e3d6");

      for (let i = 0; i < 12; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 110, 0);
        ctx.bezierCurveTo(
          i * 110 + 120,
          height * 0.3,
          i * 110 - 100,
          height * 0.6,
          i * 110 + 40,
          height
        );

        ctx.strokeStyle = "rgba(170,140,75,0.12)";
        ctx.lineWidth = 8;
        ctx.stroke();
      }

      drawDecoration(ctx, width, height, "#b89a54");

      drawHeader(ctx, width, "#987321");

      drawText(
        ctx,
        "ELEGANCE & QUALITY",
        width / 2,
        height * 0.27,
        width * 0.85,
        43,
        "#987321"
      );

      productTitle("#17130d");
      imageBox();
      brandText("#987321");
      priceBox("#17130d", "#e8ca75");
      drawOffer(ctx, width, height * 0.87, "#d9c38e");
      drawFooter(ctx, width, height, "#987321");
    }

    setPosterGenerated(true);
  };

  const copyCaption = async () => {
    if (!caption) return;

    try {
      await navigator.clipboard.writeText(caption);
      alert("Caption copied successfully!");
    } catch {
      alert("Unable to copy caption.");
    }
  };

  const downloadPoster = () => {
    if (!posterGenerated) return;

    const link = document.createElement("a");

    link.download = `Zam-Zam-${formData.productName.replace(
      /\s+/g,
      "-"
    )}-Poster.png`;

    link.href = canvasRef.current.toDataURL("image/png");
    link.click();
  };

  return (
    <main className="post-generator">

      <Link to="/admin/social-ai" className="post-back-link">
        ← Back to Social AI
      </Link>

      <section className="post-generator-header">
        <h1>🎨 Zam Zam AI Post & Poster Generator</h1>
        <p>
          Create promotional Instagram captions and professional posters.
        </p>
      </section>

      <div className="post-generator-layout">

        {/* PRODUCT DETAILS */}
        <section className="post-form-card">
          <h2>Post Details</h2>

          <label>Product Category</label>
          <select
            name="category"
            value={formData.category}
            onChange={handleChange}
          >
            {[
              "Cement",
              "Steel",
              "Tiles",
              "Doors",
              "Paints",
              "Hardware",
              "Electrical",
              "PVC Pipes",
              "Other",
            ].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <label>Product Name *</label>
          <input
            name="productName"
            value={formData.productName}
            onChange={handleChange}
            placeholder="Example: UltraTech Cement"
          />

          <label>Brand Name</label>
          <input
            name="brand"
            value={formData.brand}
            onChange={handleChange}
            placeholder="Example: UltraTech"
          />

          <label>Product Price (₹)</label>
          <input
            type="number"
            name="price"
            min="0"
            value={formData.price}
            onChange={handleChange}
            placeholder="Enter price"
          />

          <label>Special Offer</label>
          <input
            name="offer"
            value={formData.offer}
            onChange={handleChange}
            placeholder="Example: Special discount"
          />

          <label>Post Type</label>
          <select
            name="postType"
            value={formData.postType}
            onChange={handleChange}
          >
            <option>Promotional</option>
            <option>Festival</option>
            <option>New Arrival</option>
            <option>Discount</option>
          </select>

          <label>Poster Design (8 Designs)</label>
          <select
            name="template"
            value={formData.template}
            onChange={handleChange}
          >
            {POSTER_DESIGNS.map((design) => (
              <option key={design.value} value={design.value}>
                {design.label}
              </option>
            ))}
          </select>

          <label>Instagram Format</label>
          <select
            name="format"
            value={formData.format}
            onChange={handleChange}
          >
            <option value="square">Square (1080 × 1080)</option>
            <option value="portrait">Portrait (1080 × 1350)</option>
            <option value="story">Story (1080 × 1920)</option>
          </select>

          <label>Upload Product Image</label>
          <input
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
          />

          {productImage && (
            <img
              src={productImage}
              alt="Product preview"
              className="post-upload-preview"
            />
          )}

          <button
            type="button"
            className="post-generate-button"
            onClick={generateCaption}
          >
            ✨ Generate Caption
          </button>

          <button
            type="button"
            className="post-generate-button"
            onClick={drawPoster}
          >
            🎨 Generate Poster
          </button>
        </section>

        {/* PREVIEW */}
        <section className="post-preview-card">
          <h2>Instagram Preview</h2>

          {caption && (
            <>
              <textarea
                className="post-caption-output"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                rows={12}
              />

              <button
                type="button"
                className="post-copy-button"
                onClick={copyCaption}
              >
                📋 Copy Caption
              </button>
            </>
          )}

          {posterGenerated && (
            <>
              <div className="poster-canvas-preview">
                <canvas
                  ref={canvasRef}
                />
              </div>

              <button
                type="button"
                className="post-copy-button"
                onClick={downloadPoster}
              >
                ⬇️ Download Poster PNG
              </button>
            </>
          )}

          {!caption && !posterGenerated && (
            <div className="post-empty-preview">
              <span>🎨</span>
              <h3>Your poster will appear here</h3>
              <p>
                Enter product details, select a design and generate
                your Instagram poster.
              </p>
            </div>
          )}
        </section>

      </div>

    </main>
  );
}

export default PostGenerator;
