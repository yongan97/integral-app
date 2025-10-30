import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
} from "@react-pdf/renderer";
import type { ConsolidatedPosition, ConsolidationSummary } from "@/lib/domain";
import { formatQuantity, formatPrice, formatCurrency } from "@/lib/domain";

// Registrar fuentes (usando fuentes del sistema)
// Para fuentes personalizadas, descárgalas y agrégalas al proyecto
Font.register({
  family: "Roboto",
  fonts: [
    {
      src: "https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-regular-webfont.ttf",
    },
    {
      src: "https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-bold-webfont.ttf",
      fontWeight: "bold",
    },
  ],
});

// Estilos para el PDF
const styles = StyleSheet.create({
  // Página
  page: {
    padding: 30,
    fontFamily: "Roboto",
    fontSize: 10,
  },

  // Portada
  coverPage: {
    padding: 40,
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    height: "100%",
  },
  logo: {
    fontSize: 48,
    fontWeight: "bold",
    color: "#3b82f6",
    marginBottom: 20,
    letterSpacing: 2,
  },
  coverTitle: {
    fontSize: 28,
    fontWeight: "bold",
    marginBottom: 10,
    textAlign: "center",
  },
  coverSubtitle: {
    fontSize: 16,
    color: "#666",
    marginBottom: 40,
    textAlign: "center",
  },
  coverDate: {
    fontSize: 12,
    color: "#999",
    marginTop: 60,
  },

  // Sección
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 10,
    color: "#1f2937",
    borderBottom: "2 solid #3b82f6",
    paddingBottom: 5,
  },

  // Resumen
  summaryGrid: {
    display: "flex",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 20,
  },
  summaryCard: {
    flex: 1,
    minWidth: "45%",
    padding: 10,
    backgroundColor: "#f3f4f6",
    borderRadius: 4,
    border: "1 solid #d1d5db",
  },
  summaryLabel: {
    fontSize: 9,
    color: "#6b7280",
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1f2937",
  },

  // Tabla
  table: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
    borderWidth: 1,
    borderColor: "#d1d5db",
  },
  tableHeader: {
    display: "flex",
    flexDirection: "row",
    backgroundColor: "#3b82f6",
    borderBottomWidth: 1,
    borderColor: "#d1d5db",
    padding: 6,
  },
  tableHeaderCell: {
    fontSize: 8,
    fontWeight: "bold",
    color: "#ffffff",
    textAlign: "center",
  },
  tableRow: {
    display: "flex",
    flexDirection: "row",
    borderBottomWidth: 1,
    borderColor: "#e5e7eb",
    padding: 5,
  },
  tableRowAlt: {
    display: "flex",
    flexDirection: "row",
    borderBottomWidth: 1,
    borderColor: "#e5e7eb",
    padding: 5,
    backgroundColor: "#f9fafb",
  },
  tableCell: {
    fontSize: 8,
    textAlign: "center",
    color: "#374151",
  },

  // Columnas de tabla (anchos)
  col1: { width: "18%" }, // Instrumento
  col2: { width: "12%" }, // Symbol
  col3: { width: "12%" }, // Market
  col4: { width: "13%" }, // Cantidad
  col5: { width: "13%" }, // Precio
  col6: { width: "15%" }, // Valor
  col7: { width: "9%" }, // Moneda
  col8: { width: "8%" }, // Archivos

  // Footer
  footer: {
    position: "absolute",
    bottom: 20,
    left: 30,
    right: 30,
    textAlign: "center",
    fontSize: 8,
    color: "#9ca3af",
    borderTop: "1 solid #e5e7eb",
    paddingTop: 10,
  },

  // Metadata
  metadata: {
    fontSize: 8,
    color: "#6b7280",
    marginBottom: 20,
  },
});

/**
 * Componente de Portada
 */
const CoverPage: React.FC<{ date: string }> = ({ date }) => (
  <Page size="A4" style={styles.coverPage}>
    <Text style={styles.logo}>INTEGRAL</Text>
    <Text style={styles.coverTitle}>Reporte de Consolidación</Text>
    <Text style={styles.coverSubtitle}>
      Posiciones consolidadas del portfolio
    </Text>
    <Text style={styles.coverDate}>Generado el {date}</Text>
  </Page>
);

/**
 * Componente de Resumen
 */
const SummaryPage: React.FC<{ summary: ConsolidationSummary }> = ({ summary }) => (
  <Page size="A4" style={styles.page}>
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Resumen Ejecutivo</Text>

      <View style={styles.summaryGrid}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Archivos Activos</Text>
          <Text style={styles.summaryValue}>{summary.activeFilesCount}</Text>
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Instrumentos Únicos</Text>
          <Text style={styles.summaryValue}>{summary.totalInstrumentsCount}</Text>
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Posiciones Totales</Text>
          <Text style={styles.summaryValue}>{summary.positionsByInstrument}</Text>
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Valor Estimado</Text>
          <Text style={styles.summaryValue}>
            {summary.totalEstimatedValue !== null
              ? formatPrice(summary.totalEstimatedValue)
              : "N/A"}
          </Text>
        </View>
      </View>
    </View>

    {/* Resumen por Moneda */}
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Distribución por Moneda</Text>

      <View style={styles.table}>
        <View style={styles.tableHeader}>
          <Text style={[styles.tableHeaderCell, { width: "33%" }]}>Moneda</Text>
          <Text style={[styles.tableHeaderCell, { width: "33%" }]}>Instrumentos</Text>
          <Text style={[styles.tableHeaderCell, { width: "34%" }]}>Valor Total</Text>
        </View>

        {summary.byCurrency.map((curr, index) => (
          <View
            key={curr.currency}
            style={index % 2 === 0 ? styles.tableRow : styles.tableRowAlt}
          >
            <Text style={[styles.tableCell, { width: "33%" }]}>{curr.currency}</Text>
            <Text style={[styles.tableCell, { width: "33%" }]}>
              {curr.instrumentsCount}
            </Text>
            <Text style={[styles.tableCell, { width: "34%" }]}>
              {curr.totalValue !== null
                ? formatCurrency(curr.totalValue, curr.currency)
                : "N/A"}
            </Text>
          </View>
        ))}
      </View>
    </View>
  </Page>
);

/**
 * Componente de Tabla de Posiciones (puede ser múltiples páginas)
 */
const PositionsPages: React.FC<{ positions: ConsolidatedPosition[] }> = ({
  positions,
}) => {
  // Dividir en páginas (aproximadamente 25 filas por página)
  const rowsPerPage = 25;
  const pages: ConsolidatedPosition[][] = [];

  for (let i = 0; i < positions.length; i += rowsPerPage) {
    pages.push(positions.slice(i, i + rowsPerPage));
  }

  return (
    <>
      {pages.map((pagePositions, pageIndex) => (
        <Page key={pageIndex} size="A4" style={styles.page}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Posiciones Consolidadas (Página {pageIndex + 1} de {pages.length})
            </Text>

            <View style={styles.table}>
              {/* Header */}
              <View style={styles.tableHeader}>
                <Text style={[styles.tableHeaderCell, styles.col1]}>Instrumento</Text>
                <Text style={[styles.tableHeaderCell, styles.col2]}>Symbol</Text>
                <Text style={[styles.tableHeaderCell, styles.col3]}>Market</Text>
                <Text style={[styles.tableHeaderCell, styles.col4]}>Cantidad</Text>
                <Text style={[styles.tableHeaderCell, styles.col5]}>Precio Avg</Text>
                <Text style={[styles.tableHeaderCell, styles.col6]}>Valor Total</Text>
                <Text style={[styles.tableHeaderCell, styles.col7]}>Moneda</Text>
                <Text style={[styles.tableHeaderCell, styles.col8]}>Archivos</Text>
              </View>

              {/* Rows */}
              {pagePositions.map((position, index) => (
                <View
                  key={position.instrumentKey}
                  style={index % 2 === 0 ? styles.tableRow : styles.tableRowAlt}
                >
                  <Text style={[styles.tableCell, styles.col1]}>
                    {position.instrumentKey}
                  </Text>
                  <Text style={[styles.tableCell, styles.col2]}>
                    {position.symbol || "-"}
                  </Text>
                  <Text style={[styles.tableCell, styles.col3]}>
                    {position.market || "-"}
                  </Text>
                  <Text style={[styles.tableCell, styles.col4]}>
                    {formatQuantity(position.qtySum, 2)}
                  </Text>
                  <Text style={[styles.tableCell, styles.col5]}>
                    {position.avgPrice !== null
                      ? formatPrice(position.avgPrice)
                      : "-"}
                  </Text>
                  <Text style={[styles.tableCell, styles.col6]}>
                    {position.totalValue !== null
                      ? formatPrice(position.totalValue)
                      : "-"}
                  </Text>
                  <Text style={[styles.tableCell, styles.col7]}>{position.currency}</Text>
                  <Text style={[styles.tableCell, styles.col8]}>
                    {position.fileCount}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* Footer */}
          <Text style={styles.footer}>
            Integral - Reporte de Consolidación | Página {pageIndex + 1} de{" "}
            {pages.length}
          </Text>
        </Page>
      ))}
    </>
  );
};

/**
 * Documento PDF completo
 */
export const ConsolidationPDFDocument: React.FC<{
  positions: ConsolidatedPosition[];
  summary: ConsolidationSummary;
}> = ({ positions, summary }) => {
  const currentDate = new Date().toLocaleString("es-AR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <Document
      title="Reporte de Consolidación - Integral"
      author="Integral"
      subject="Posiciones consolidadas del portfolio"
      creator="Integral App"
    >
      <CoverPage date={currentDate} />
      <SummaryPage summary={summary} />
      <PositionsPages positions={positions} />
    </Document>
  );
};

/**
 * Genera un PDF con el reporte de consolidación
 * (Esta función se usa en el endpoint, no exporta el componente directamente)
 */
export { ConsolidationPDFDocument as default };
