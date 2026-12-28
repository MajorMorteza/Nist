import { AiHomeButton } from "@/components/AiButton";
import { IconSymbol, Mother, Span } from "@/components/Elements";
import { AcrylicCard, PressableScale, Reveal } from "@/components/WinUI";
import { Colors } from "@/constants/Colors";
import { getDbConnection } from "@/hooks/DB/helpers";
import { getTransactions, type Transaction } from "@/hooks/DB/reports/useTransactions";
import {useColorScheme, useColors } from "@/hooks/useColorScheme";
import { useDataRevision } from "@/hooks/BackEnd/useDataRevision";
import { useUserName } from "@/hooks/useUserName";
import { useFocusEffect, router } from "expo-router";
import moment from "jalali-moment";
import React, { useCallback, useState } from "react";
import { Image, ScrollView, StyleSheet, View } from "react-native";

const fa = (n: number) =>
  Math.round(Math.abs(n)).toLocaleString("fa-IR") + " تومان";

export default function Dashboard() {
  const colors = useColors();
  const { name } = useUserName();
  const revision = useDataRevision();
  const [totals, setTotals] = useState({ income: 0, spending: 0, monthIn: 0, monthOut: 0 });
  const [recent, setRecent] = useState<Transaction[]>([]);

  const load = useCallback(async () => {
    try {
      const db = await getDbConnection();
      const start = moment().locale("fa").startOf("jMonth").locale("en").format("YYYY-MM-DD");
      const q = async (sql: string, p: any[] = []) =>
        (await db.getFirstAsync<{ t: number | null }>(sql, p))?.t ?? 0;
      const [income, spending, monthIn, monthOut, tx] = await Promise.all([
        q("SELECT SUM(amount) t FROM incomes"),
        q("SELECT SUM(amount) t FROM spendings"),
        q("SELECT SUM(amount) t FROM incomes WHERE DATE(transaction_date) >= ?", [start]),
        q("SELECT SUM(amount) t FROM spendings WHERE DATE(transaction_date) >= ?", [start]),
        getTransactions(8, 0),
      ]);
      setTotals({ income, spending, monthIn, monthOut });
      setRecent(tx);
    } catch {}
  }, [revision]);

  useFocusEffect(useCallback(() => { load(); }, [load]));
  const balance = totals.income - totals.spending;
  const today = moment().locale("fa").format("dddd jD jMMMM jYYYY");

  return (
    <Mother _Hpadding={18}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <Reveal index={0}>
          <View style={styles.headerRow}>
            <View style={styles.flex}>
              <Span type="subtitle" style={{ color: colors.muted }}>{today}</Span>
              <Span type="title" style={styles.h1}>{name ? `سلام ${name} 👋` : "سلام 👋"}</Span>
            </View>
            <View
              style={[
                styles.logoFrame,
                { backgroundColor: colors.infoBackground, borderRadius: Math.min(colors.radiusCard, 22) },
              ]}
            >
              <Image
                source={require("@/assets/images/icon.png")}
                style={styles.logo}
                accessibilityLabel="لوگوی نیست"
              />
              <Span type="defaultBold" style={[styles.logoName, { color: colors.text }]} maxFontSizeMultiplier={1.2}>nist</Span>
            </View>
          </View>
        </Reveal>

        <Reveal index={1}>
          <View style={[styles.balance, { backgroundColor: colors.petrol, borderRadius: colors.radiusSheet }]}>
            <Span style={{ color: colors.balanceMuted }}>موجودی کلی</Span>
            <Span type="defaultBold" style={styles.balanceNum}>
              {balance < 0 ? "−" : ""}{fa(balance)}
            </Span>
            <View style={styles.balanceRow}>
              <Span style={{ color: colors.balanceIncome }}>▲ درآمد این ماه: {fa(totals.monthIn)}</Span>
              <Span style={{ color: colors.balanceExpense }}>▼ هزینه این ماه: {fa(totals.monthOut)}</Span>
            </View>
          </View>
        </Reveal>

        <Reveal index={2}>
          <AiHomeButton />
        </Reveal>

        <View style={styles.cardsRow}>
          <Reveal index={2} style={styles.flex}>
            <PressableScale onPress={() => router.navigate("/(tabs)/income")}>
              <AcrylicCard>
                <IconSymbol type="Ionicons" name="trending-up" size={26} color={colors.income} />
                <Span type="defaultSemiBold">درآمد</Span>
                <Span style={{ color: colors.muted }}>{fa(totals.income)}</Span>
              </AcrylicCard>
            </PressableScale>
          </Reveal>
          <Reveal index={3} style={styles.flex}>
            <PressableScale onPress={() => router.navigate("/(tabs)/spending")}>
              <AcrylicCard>
                <IconSymbol type="Ionicons" name="trending-down" size={26} color={colors.theRed} />
                <Span type="defaultSemiBold">هزینه</Span>
                <Span style={{ color: colors.muted }}>{fa(totals.spending)}</Span>
              </AcrylicCard>
            </PressableScale>
          </Reveal>
        </View>

        <Reveal index={4}>
          <Span type="defaultBold" style={styles.section}>تراکنش‌های اخیر</Span>
        </Reveal>
        {recent.length === 0 ? (
          <Reveal index={5}>
            <AcrylicCard>
              <Span style={{ color: colors.muted }}>
                هنوز تراکنشی ثبت نشده. از بخش هزینه یا درآمد، اولین تراکنشت رو ثبت کن.
              </Span>
            </AcrylicCard>
          </Reveal>
        ) : (
          recent.map((t, i) => (
            <Reveal key={t.type + t.id} index={5 + i}>
              <AcrylicCard style={styles.tx}>
                <View style={[styles.txIcon, { backgroundColor: t.type === "income" ? colors.successBackground : colors.dangerBackground }]}>
                  <IconSymbol type="Ionicons" name={t.type === "income" ? "arrow-down-circle" : "arrow-up-circle"} size={24} color={t.type === "income" ? colors.income : colors.theRed} />
                </View>
                <View style={styles.flex}>
                  <Span type="defaultSemiBold">{t.reason || (t.type === "income" ? "درآمد" : "هزینه")}</Span>
                  <Span style={{ color: colors.muted, fontSize: 13 }}>
                    {moment(t.transaction_date).locale("fa").format("jD jMMMM")}
                  </Span>
                </View>
                <Span type="defaultBold" style={{ color: t.type === "income" ? colors.income : colors.theRed }}>
                  {t.type === "income" ? "+" : "−"}{fa(t.amount)}
                </Span>
              </AcrylicCard>
            </Reveal>
          ))
        )}
        <View style={{ height: 110 }} />
      </ScrollView>
    </Mother>
  );
}

const styles = StyleSheet.create({
  scroll: { direction: "rtl", paddingTop: 8, gap: 14 },
  h1: { fontSize: 28, marginTop: 2 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  logoFrame: { width: 64, alignItems: "center", justifyContent: "center", overflow: "hidden", paddingVertical: 6, gap: 2 },
  logoName: { fontSize: 13, lineHeight: 16 },
  logo: { width: 54, height: 54, borderRadius: 16 },
  balance: { padding: 20, gap: 6 },
  balanceNum: { color: "#ffffff", fontSize: 32, lineHeight: 44 },
  balanceRow: { flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap", gap: 8 },
  cardsRow: { flexDirection: "row", gap: 12 },
  flex: { flex: 1 },
  section: { fontSize: 19, marginTop: 6 },
  tx: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  txIcon: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center" },
});
