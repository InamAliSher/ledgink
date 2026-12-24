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
});
