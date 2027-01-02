// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { detectBankFormat, parseCamt053, parseMt940, parseOfx } from "./bank-formats";

let n = 0;
const id = () => `id-${++n}`;

describe("bank statement formats", () => {
  it("detects formats", () => {
    expect(detectBankFormat("<BkToCstmrStmt>")).toBe("camt053");
    expect(detectBankFormat(":20:REF\n:61:261224C100,00")).toBe("mt940");
    expect(detectBankFormat("OFXHEADER:100\n<OFX>")).toBe("ofx");
    expect(detectBankFormat("Date,Desc,Amount")).toBe("csv");
  });

  it("parses CAMT.053 credit and debit", () => {
    const xml = `<BkToCstmrStmt><Stmt>
      <Ntry><Amt Ccy="PKR">1000.00</Amt><CdtDbtInd>CRDT</CdtDbtInd>
      <BookgDt><Dt>2026-12-24</Dt></BookgDt><AddtlNtryInf>Client payment</AddtlNtryInf></Ntry>
      <Ntry><Amt Ccy="PKR">250.50</Amt><CdtDbtInd>DBIT</CdtDbtInd>
      <BookgDt><Dt>2026-12-24</Dt></BookgDt><AddtlNtryInf>Rent</AddtlNtryInf></Ntry>
    </Stmt></BkToCstmrStmt>`;
    const { lines, errors } = parseCamt053(xml, "PKR", id);
    expect(errors).toEqual([]);
    expect(lines.map((l) => l.amountMinor)).toEqual([100000n, -25050n]);
    expect(lines[0]?.description).toBe("Client payment");
  });

  it("parses MT940", () => {
    const text = ":20:START\n:61:2612241224C1000,00NTRFNONREF\n:86:Client payment\n:61:261224D250,50NTRF\n:86:Rent\n-";
    const { lines } = parseMt940(text, "PKR", id);
    expect(lines.map((l) => l.amountMinor)).toEqual([100000n, -25050n]);
    expect(lines[0]?.date).toBe("2026-12-24");
  });

  it("parses OFX", () => {
    const text = `<OFX><STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20261224<TRNAMT>1000.00<NAME>Client</STMTTRN>
      <STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261224<TRNAMT>-250.50<NAME>Rent</STMTTRN></OFX>`;
    const { lines } = parseOfx(text, "PKR", id);
    expect(lines.map((l) => l.amountMinor)).toEqual([100000n, -25050n]);
  });

  it("rejects impossible dates and foreign currency in every format", () => {
    const camt = (ccy: string, date: string) => `<BkToCstmrStmt><Stmt>
      <Ntry><Amt Ccy="${ccy}">10.00</Amt><CdtDbtInd>CRDT</CdtDbtInd>
      <BookgDt><Dt>${date}</Dt></BookgDt></Ntry></Stmt></BkToCstmrStmt>`;
    expect(parseCamt053(camt("PKR", "2027-02-31"), "PKR", id).lines).toEqual([]);
    expect(parseCamt053(camt("EUR", "2026-12-24"), "PKR", id).errors[0])
      .toContain("statement currency does not match");
    const ofx = (ccy: string, date: string) =>
      `<OFX><CURDEF>${ccy}<STMTTRN><DTPOSTED>${date}<TRNAMT>10.00</STMTTRN></OFX>`;
    expect(parseOfx(ofx("PKR", "20270231"), "PKR", id).lines).toEqual([]);
    expect(parseOfx(ofx("USD", "20261224"), "PKR", id).errors[0])
      .toContain("statement currency does not match");
    expect(parseMt940(":60F:C261224EUR1000,00\n:61:261224C10,00NTRFNONREF\n:86:X", "PKR", id).lines)
      .toEqual([]);
    expect(parseMt940(":61:270231C10,00NTRFNONREF\n:86:X", "PKR", id).lines).toEqual([]);
    expect(parseMt940(":61:280229C10,00NTRFNONREF\n:86:X", "PKR", id).lines[0]?.date)
      .toBe("2028-02-29");
    // Two-digit years pivot: a 1999 statement is not dated 2099.
    expect(parseMt940(":61:991231C10,00NTRFNONREF\n:86:X", "PKR", id).lines[0]?.date)
      .toBe("1999-12-31");
  });

  it("keeps reversal signs straight and reads funds codes and expected marks", () => {
    // CAMT: RvslInd flags the reversal, CdtDbtInd already carries
    // the cash effect, so a reversed credit stays negative.
    const camt = `<BkToCstmrStmt><Stmt>
      <Ntry><Amt Ccy="PKR">640.00</Amt><CdtDbtInd>DBIT</CdtDbtInd><RvslInd>true</RvslInd>
      <BookgDt><Dt>2026-12-24</Dt></BookgDt></Ntry>
      <Ntry><Amt Ccy="PKR">10.00</Amt><CdtDbtInd>CRDT</CdtDbtInd><RvslInd>true</RvslInd>
      <BookgDt><Dt>2026-12-24</Dt></BookgDt></Ntry></Stmt></BkToCstmrStmt>`;
    expect(parseCamt053(camt, "PKR", id).lines.map((l) => l.amountMinor))
      .toEqual([-64000n, 1000n]);
    // MT940: RC out, RD in, funds code after the mark, EC/ED skipped.
    const mt = ":60F:C261224PKR1000,00\n"
      + ":61:261224RCR640,00NTRFNONREF\n:86:Returned credit\n"
      + ":61:261224RDR100,00NTRFNONREF\n:86:Returned debit\n"
      + ":61:261224CR25,00NTRFNONREF\n:86:Credit with funds code\n"
      + ":61:261224EC50,00NTRFNONREF\n:86:Expected credit\n-";
    const parsed = parseMt940(mt, "PKR", id);
    expect(parsed.lines.map((l) => l.amountMinor)).toEqual([-64000n, 10000n, 2500n]);
    expect(parsed.errors).toEqual(["Line 4: expected entry is not booked yet"]);
  });
});
