const PDFDocument = require("pdfkit");

const PAGE_MARGIN = 48;
const FOOTER_SPACE = 30;
const CONTENT_WIDTH = 595.28 - PAGE_MARGIN * 2;
const COLORS = {
  ink: "#0f172a",
  muted: "#64748b",
  line: "#e2e8f0",
  panel: "#f8fafc",
  indigo: "#4f46e5",
  teal: "#0f766e",
  orange: "#ea580c",
  green: "#047857",
  red: "#be123c",
};

const cleanText = (value, fallback = "Not available") => {
  if (typeof value !== "string") {
    return fallback;
  }

  const cleaned = value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
  return cleaned || fallback;
};

const formatUsd = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(value) || 0);

const formatDate = (value) =>
  new Intl.DateTimeFormat("en-US", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(value));

const formatMonth = (date) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  }).format(date);

const buildMonthlyTrendBuckets = (trends, period) => {
  if (!Array.isArray(trends) || trends.length === 0 || !period?.from || !period?.to) {
    return [];
  }

  const countsByMonth = new Map(
    trends.map((item) => {
      const date = new Date(item.bucket);
      return [
        `${date.getUTCFullYear()}-${date.getUTCMonth()}`,
        Number(item.count) || 0,
      ];
    })
  );
  const cursor = new Date(`${period.from}T00:00:00.000Z`);
  const finalMonth = new Date(`${period.to}T00:00:00.000Z`);
  cursor.setUTCDate(1);
  finalMonth.setUTCDate(1);

  const buckets = [];
  while (cursor.getTime() <= finalMonth.getTime()) {
    const key = `${cursor.getUTCFullYear()}-${cursor.getUTCMonth()}`;
    buckets.push({
      date: new Date(cursor),
      count: countsByMonth.get(key) || 0,
    });
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }

  return buckets;
};

const ensureSpace = (doc, state, height) => {
  const bottom = doc.page.height - PAGE_MARGIN - FOOTER_SPACE;
  if (state.y + height > bottom) {
    doc.addPage();
    state.y = PAGE_MARGIN;
  }
};

const drawSectionHeading = (doc, state, title) => {
  ensureSpace(doc, state, 32);
  doc
    .font("Helvetica-Bold")
    .fontSize(13)
    .fillColor(COLORS.ink)
    .text(title, PAGE_MARGIN, state.y);
  state.y = doc.y + 8;
};

const drawParagraph = (doc, state, value, options = {}) => {
  const text = cleanText(value, options.fallback || "Not available");
  const fontSize = options.fontSize || 10;
  const color = options.color || COLORS.ink;
  const width = options.width || CONTENT_WIDTH;

  doc.font(options.bold ? "Helvetica-Bold" : "Helvetica").fontSize(fontSize);
  const height = doc.heightOfString(text, { width, lineGap: 3 });
  ensureSpace(doc, state, height + 10);
  doc
    .fillColor(color)
    .text(text, PAGE_MARGIN, state.y, { width, lineGap: 3 });
  state.y = doc.y + 8;
};

const drawBulletList = (doc, state, items, emptyMessage) => {
  if (!Array.isArray(items) || items.length === 0) {
    drawParagraph(doc, state, emptyMessage, { color: COLORS.muted });
    return;
  }

  for (const item of items) {
    drawParagraph(doc, state, `- ${cleanText(item)}`, { fontSize: 10 });
  }
};

const drawMetricCards = (doc, state, summary) => {
  const metrics = [
    ["Total votes", summary.totalVotes],
    ["Interested votes", summary.interestedVotes],
    ["Not interested", summary.notInterestedVotes],
    ["Interest rate", `${Number(summary.interestRate) || 0}%`],
    ["Feedback entries", summary.totalFeedback],
  ];
  const gap = 10;
  const columns = 3;
  const cardWidth = (CONTENT_WIDTH - gap * (columns - 1)) / columns;
  const cardHeight = 55;
  const rows = Math.ceil(metrics.length / columns);
  ensureSpace(doc, state, rows * cardHeight + (rows - 1) * gap + 5);

  metrics.forEach(([label, value], index) => {
    const row = Math.floor(index / columns);
    const column = index % columns;
    const x = PAGE_MARGIN + column * (cardWidth + gap);
    const y = state.y + row * (cardHeight + gap);
    doc
      .roundedRect(x, y, cardWidth, cardHeight, 7)
      .fillAndStroke(COLORS.panel, COLORS.line);
    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor(COLORS.muted)
      .text(label, x + 10, y + 9, { width: cardWidth - 20 });
    doc
      .font("Helvetica-Bold")
      .fontSize(15)
      .fillColor(COLORS.ink)
      .text(String(value ?? 0), x + 10, y + 25, { width: cardWidth - 20 });
  });

  state.y += rows * cardHeight + (rows - 1) * gap + 14;
};

const drawTrendChart = (doc, state, title, trends, period, color, emptyMessage) => {
  const buckets = buildMonthlyTrendBuckets(trends, period);
  ensureSpace(doc, state, buckets.length ? 205 : 60);
  doc
    .font("Helvetica-Bold")
    .fontSize(10)
    .fillColor(COLORS.ink)
    .text(title, PAGE_MARGIN, state.y);
  state.y = doc.y + 6;

  if (buckets.length === 0) {
    drawParagraph(doc, state, emptyMessage, { color: COLORS.muted });
    return;
  }

  const chartX = PAGE_MARGIN + 35;
  const chartY = state.y + 5;
  const chartWidth = CONTENT_WIDTH - 45;
  const chartHeight = 112;
  const chartBottom = chartY + chartHeight;
  const maxValue = Math.max(1, ...buckets.map((bucket) => bucket.count));

  doc.font("Helvetica").fontSize(7).fillColor(COLORS.muted);
  for (let guide = 0; guide <= 3; guide += 1) {
    const y = chartY + (chartHeight * guide) / 3;
    const value = Math.round(maxValue * (3 - guide) / 3);
    doc
      .strokeColor(COLORS.line)
      .lineWidth(0.5)
      .moveTo(chartX, y)
      .lineTo(chartX + chartWidth, y)
      .stroke();
    doc.text(String(value), PAGE_MARGIN, y - 4, { width: 26, align: "right" });
  }

  const points = buckets.map((bucket, index) => {
    const x =
      buckets.length === 1
        ? chartX + chartWidth / 2
        : chartX + (chartWidth * index) / (buckets.length - 1);
    const y = chartBottom - (bucket.count / maxValue) * (chartHeight - 8);
    return { x, y, bucket };
  });

  if (points.length > 1) {
    doc
      .strokeColor(color)
      .lineWidth(2)
      .moveTo(points[0].x, points[0].y);
    for (const point of points.slice(1)) {
      doc.lineTo(point.x, point.y);
    }
    doc.stroke();
  }

  doc.fillColor(color);
  for (const point of points) {
    doc.circle(point.x, point.y, 2.5).fill();
    doc
      .font("Helvetica")
      .fontSize(7)
      .fillColor(COLORS.muted)
      .text(formatMonth(point.bucket.date), point.x - 19, chartBottom + 6, {
        width: 38,
        align: "center",
      });
  }

  state.y = chartBottom + 27;
};

const drawInsights = (doc, state, insights) => {
  drawSectionHeading(doc, state, "AI-generated validation insights");

  if (insights.status !== "ready") {
    drawParagraph(
      doc,
      state,
      insights.message ||
        "AI insights were unavailable; actual product and voting data are included above.",
      { color: COLORS.muted }
    );
    return;
  }

  if (insights.feedbackSampled) {
    drawParagraph(
      doc,
      state,
      `AI analysis used a sample of ${insights.feedbackAnalyzed} feedback entries.`,
      { color: COLORS.muted, fontSize: 9 }
    );
  }
  if (insights.evidenceNote) {
    drawParagraph(doc, state, insights.evidenceNote, {
      color: COLORS.muted,
      fontSize: 9,
    });
  }
  if (insights.sentimentDistribution) {
    const { positive = 0, neutral = 0, negative = 0 } =
      insights.sentimentDistribution;
    drawParagraph(
      doc,
      state,
      `Sentiment among analyzed feedback: ${positive} positive, ${neutral} neutral, ${negative} negative.`
    );
  }

  const sections = [
    ["Consumer feedback summary", insights.feedbackSummary],
    ["Overall validation", insights.overallValidation],
  ];
  for (const [heading, value] of sections) {
    drawSectionHeading(doc, state, heading);
    drawParagraph(doc, state, value);
  }

  const lists = [
    ["Common themes", insights.commonThemes],
    ["Product strengths", insights.strengths],
    ["Product weaknesses", insights.weaknesses],
    ["Improvement suggestions", insights.improvementSuggestions],
  ];
  for (const [heading, items] of lists) {
    drawSectionHeading(doc, state, heading);
    drawBulletList(
      doc,
      state,
      items,
      "No conclusions were established from the available feedback."
    );
  }
};

const renderReport = (doc, report) => {
  const state = { y: PAGE_MARGIN };
  const product = report.product;

  doc
    .roundedRect(PAGE_MARGIN, 38, CONTENT_WIDTH, 86, 12)
    .fill(COLORS.ink);
  doc
    .font("Helvetica-Bold")
    .fontSize(22)
    .fillColor("#ffffff")
    .text("ValidIQ Product Validation Report", PAGE_MARGIN + 18, 58, {
      width: CONTENT_WIDTH - 36,
    });
  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor("#cbd5e1")
    .text(`Generated ${formatDate(report.generatedAt)} (UTC)`, PAGE_MARGIN + 18, 94);

  state.y = 145;
  drawParagraph(doc, state, cleanText(product.title), {
    fontSize: 19,
    bold: true,
  });
  drawSectionHeading(doc, state, "Product details");
  drawParagraph(doc, state, product.description);
  drawParagraph(doc, state, `Category: ${cleanText(product.category)}`, {
    bold: true,
  });
  drawParagraph(doc, state, `Expected product price: ${formatUsd(product.expectedPrice)}`, {
    bold: true,
  });

  drawSectionHeading(doc, state, "Actual platform data");
  drawMetricCards(doc, state, report.summary);
  drawParagraph(
    doc,
    state,
    "Vote and feedback counts are actual ValidIQ records. Interest rate is interested votes divided by total votes; zero votes yields 0%.",
    { color: COLORS.muted, fontSize: 9 }
  );

  drawSectionHeading(doc, state, "Monthly trends");
  drawParagraph(
    doc,
    state,
    `Reporting period: ${formatDate(report.trendPeriod.from)} through ${formatDate(report.trendPeriod.to)} (UTC).`,
    { color: COLORS.muted, fontSize: 9 }
  );
  drawTrendChart(
    doc,
    state,
    "Vote records created over time",
    report.voteTrends,
    report.trendPeriod,
    COLORS.indigo,
    "No vote records were created during this reporting period."
  );
  drawTrendChart(
    doc,
    state,
    "Feedback records created over time",
    report.feedbackTrends,
    report.trendPeriod,
    COLORS.teal,
    "No feedback records were created during this reporting period."
  );
  drawParagraph(
    doc,
    state,
    "Monthly buckets with no records are shown as zero. Vote changes update an existing record and are not represented as new vote events.",
    { color: COLORS.muted, fontSize: 8 }
  );

  drawInsights(doc, state, report.insights);
};

const addFooters = (doc) => {
  const pageRange = doc.bufferedPageRange();
  for (let index = 0; index < pageRange.count; index += 1) {
    doc.switchToPage(pageRange.start + index);
    const footerY = doc.page.height - PAGE_MARGIN - 12;
    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor(COLORS.muted)
      .text("ValidIQ - Founder report", PAGE_MARGIN, footerY, {
        width: CONTENT_WIDTH / 2,
      });
    doc.text(`Page ${index + 1} of ${pageRange.count}`, PAGE_MARGIN, footerY, {
      width: CONTENT_WIDTH,
      align: "right",
    });
  }
};

const buildReportFilename = (title) => {
  const slug = cleanText(title, "product")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `validiq-${slug || "product"}-validation-report.pdf`;
};

const generateProductReportPdf = async (report) => {
  const doc = new PDFDocument({
    size: "A4",
    margins: {
      top: PAGE_MARGIN,
      bottom: PAGE_MARGIN + FOOTER_SPACE,
      left: PAGE_MARGIN,
      right: PAGE_MARGIN,
    },
    bufferPages: true,
  });

  return new Promise((resolve, reject) => {
    const chunks = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.once("end", () => resolve(Buffer.concat(chunks)));
    doc.once("error", reject);

    try {
      renderReport(doc, report);
      addFooters(doc);
      doc.end();
    } catch (error) {
      doc.destroy(error);
      reject(error);
    }
  });
};

module.exports = {
  buildMonthlyTrendBuckets,
  buildReportFilename,
  generateProductReportPdf,
};
