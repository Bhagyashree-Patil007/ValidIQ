const productReportService = require("../services/productReportService");
const pdfReportService = require("../services/pdfReportService");

const generateProductReport = async (req, res, next) => {
  try {
    const report = await productReportService.getProductReportData(
      req.user.id,
      req.params.id
    );
    const pdf = await pdfReportService.generateProductReportPdf(report);
    const filename = pdfReportService.buildReportFilename(report.product.title);

    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Length": String(pdf.length),
    });

    return res.status(200).send(pdf);
  } catch (error) {
    if (error instanceof productReportService.ProductReportError) {
      return res.status(error.statusCode).json({
        code: error.code,
        message: error.message,
      });
    }

    return next(error);
  }
};

module.exports = { generateProductReport };
