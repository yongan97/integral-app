import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  pdf,
} from "@react-pdf/renderer";
import type { Transaction, Holding } from "@/db/schema";
import { format } from "date-fns";

const styles = StyleSheet.create({
  page: {
    padding: 30,
    fontSize: 10,
    fontFamily: "Helvetica",
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 10,
    color: "#666666",
    marginBottom: 15,
  },
  table: {
    width: "100%",
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
    paddingVertical: 5,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#f5f5f5",
    borderBottomWidth: 2,
    borderBottomColor: "#000000",
    paddingVertical: 8,
    fontWeight: "bold",
  },
  tableCell: {
    flex: 1,
    paddingHorizontal: 5,
  },
  footer: {
    position: "absolute",
    bottom: 30,
    left: 30,
    right: 30,
    fontSize: 8,
    color: "#999999",
    textAlign: "center",
  },
});

interface TransactionsPDFProps {
  transactions: Transaction[];
  title: string;
}

const TransactionsPDF = ({ transactions, title }: TransactionsPDFProps) => (
  <Document>
    <Page size="A4" style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>
          Generated on {format(new Date(), "MMMM dd, yyyy 'at' HH:mm")}
        </Text>
      </View>

      <View style={styles.table}>
        <View style={styles.tableHeader}>
          <Text style={styles.tableCell}>Date</Text>
          <Text style={[styles.tableCell, { flex: 2 }]}>Description</Text>
          <Text style={styles.tableCell}>Type</Text>
          <Text style={styles.tableCell}>Amount</Text>
          <Text style={styles.tableCell}>Ticker</Text>
        </View>

        {transactions.map((tx, index) => (
          <View key={index} style={styles.tableRow}>
            <Text style={styles.tableCell}>
              {format(new Date(tx.date), "yyyy-MM-dd")}
            </Text>
            <Text style={[styles.tableCell, { flex: 2 }]}>{tx.description}</Text>
            <Text style={styles.tableCell}>{tx.type}</Text>
            <Text style={styles.tableCell}>{tx.amount}</Text>
            <Text style={styles.tableCell}>{tx.ticker || "-"}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.footer}>
        Integral - Portfolio Management System
      </Text>
    </Page>
  </Document>
);

interface HoldingsPDFProps {
  holdings: Holding[];
  title: string;
}

const HoldingsPDF = ({ holdings, title }: HoldingsPDFProps) => (
  <Document>
    <Page size="A4" style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>
          Generated on {format(new Date(), "MMMM dd, yyyy 'at' HH:mm")}
        </Text>
      </View>

      <View style={styles.table}>
        <View style={styles.tableHeader}>
          <Text style={styles.tableCell}>Ticker</Text>
          <Text style={styles.tableCell}>Quantity</Text>
          <Text style={styles.tableCell}>Avg Price</Text>
          <Text style={styles.tableCell}>Current</Text>
          <Text style={styles.tableCell}>Value</Text>
          <Text style={styles.tableCell}>Gain/Loss</Text>
        </View>

        {holdings.map((holding, index) => {
          const quantity = parseFloat(holding.quantity);
          const avgPrice = parseFloat(holding.averagePrice);
          const currentPrice = holding.currentPrice
            ? parseFloat(holding.currentPrice)
            : avgPrice;
          const currentValue = quantity * currentPrice;
          const cost = quantity * avgPrice;
          const gainLoss = currentValue - cost;

          return (
            <View key={index} style={styles.tableRow}>
              <Text style={styles.tableCell}>{holding.ticker}</Text>
              <Text style={styles.tableCell}>{quantity.toFixed(2)}</Text>
              <Text style={styles.tableCell}>${avgPrice.toFixed(2)}</Text>
              <Text style={styles.tableCell}>${currentPrice.toFixed(2)}</Text>
              <Text style={styles.tableCell}>${currentValue.toFixed(2)}</Text>
              <Text
                style={[
                  styles.tableCell,
                  { color: gainLoss >= 0 ? "#00aa00" : "#cc0000" },
                ]}
              >
                ${gainLoss.toFixed(2)}
              </Text>
            </View>
          );
        })}
      </View>

      <Text style={styles.footer}>
        Integral - Portfolio Management System
      </Text>
    </Page>
  </Document>
);

export async function generateTransactionsPDF(
  transactions: Transaction[],
  title: string = "Transactions Report"
): Promise<Buffer> {
  const blob = await pdf(
    <TransactionsPDF transactions={transactions} title={title} />
  ).toBlob();

  const buffer = await blob.arrayBuffer();
  return Buffer.from(buffer);
}

export async function generateHoldingsPDF(
  holdings: Holding[],
  title: string = "Holdings Report"
): Promise<Buffer> {
  const blob = await pdf(
    <HoldingsPDF holdings={holdings} title={title} />
  ).toBlob();

  const buffer = await blob.arrayBuffer();
  return Buffer.from(buffer);
}
