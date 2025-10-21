import { describe, it, expect, beforeEach } from "vitest";
import { ClarityValue, stringAsciiCV, uintCV, responseOkCV, responseErrorCV, cvToValue } from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_NOT_ELIGIBLE = 101;
const ERR_INSUFFICIENT_FUNDS = 102;
const ERR_INVALID_BENEFICIARY_ID = 103;
const ERR_INVALID_AMOUNT = 104;
const ERR_DISTRIBUTION_ALREADY_CLAIMED = 105;
const ERR_INVALID_TIMESTAMP = 106;
const ERR_AUTHORITY_NOT_VERIFIED = 107;
const ERR_INVALID_MIN_AMOUNT = 108;
const ERR_INVALID_MAX_AMOUNT = 109;
const ERR_DISTRIBUTION_NOT_PENDING = 110;
const ERR_INVALID_STATUS = 111;
const ERR_INVALID_CURRENCY = 112;
const ERR_INVALID_GRACE_PERIOD = 113;
const ERR_INVALID_INTEREST_RATE = 114;
const ERR_BATCH_TOO_LARGE = 115;
const ERR_INVALID_BATCH_ID = 116;
const ERR_BATCH_ALREADY_PROCESSED = 117;
const ERR_INVALID_LOCATION = 118;
const ERR_PAUSED = 119;
const ERR_NOT_PAUSED = 120;

interface PendingDistribution {
  amount: number;
  timestamp: number;
  claimed: boolean;
}

interface DistributionHistory {
  amount: number;
  timestamp: number;
}

interface BatchDistribution {
  ids: string[];
  amounts: number[];
  processed: boolean;
  timestamp: number;
}

interface Result<T> {
  ok: boolean;
  value: T | number;
}

class DistributionManagerMock {
  state: {
    admin: string;
    minDistributionAmount: number;
    maxDistributionAmount: number;
    distributionFee: number;
    authorityContract: string | null;
    systemPaused: boolean;
    gracePeriod: number;
    interestRate: number;
    currency: string;
    location: string;
    nextBatchId: number;
    pendingDistributions: Map<string, PendingDistribution>;
    distributionHistory: Map<string, Map<number, DistributionHistory>>;
    batchDistributions: Map<number, BatchDistribution>;
  } = {
    admin: "ST1TEST",
    minDistributionAmount: 100,
    maxDistributionAmount: 1000000,
    distributionFee: 50,
    authorityContract: null,
    systemPaused: false,
    gracePeriod: 7,
    interestRate: 5,
    currency: "STX",
    location: "Global",
    nextBatchId: 0,
    pendingDistributions: new Map(),
    distributionHistory: new Map(),
    batchDistributions: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1TEST";
  eligibilityCheckerMock: Map<string, boolean> = new Map();
  fundingPoolBalance: number = 1000000;
  stxTransfers: Array<{ amount: number; from: string; to: string }> = [];
  auditLogs: Array<{ action: string; details: string }> = [];
  paymentHistories: Array<{ id: string; amount: number; timestamp: number }> = [];

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      admin: "ST1TEST",
      minDistributionAmount: 100,
      maxDistributionAmount: 1000000,
      distributionFee: 50,
      authorityContract: null,
      systemPaused: false,
      gracePeriod: 7,
      interestRate: 5,
      currency: "STX",
      location: "Global",
      nextBatchId: 0,
      pendingDistributions: new Map(),
      distributionHistory: new Map(),
      batchDistributions: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1TEST";
    this.eligibilityCheckerMock = new Map();
    this.fundingPoolBalance = 1000000;
    this.stxTransfers = [];
    this.auditLogs = [];
    this.paymentHistories = [];
  }

  setEligibility(id: string, eligible: boolean) {
    this.eligibilityCheckerMock.set(id, eligible);
  }

  setAuthorityContract(contractPrincipal: string): Result<boolean> {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (this.state.authorityContract !== null) return { ok: false, value: ERR_AUTHORITY_NOT_VERIFIED };
    this.state.authorityContract = contractPrincipal;
    return { ok: true, value: true };
  }

  setMinDistributionAmount(newMin: number): Result<boolean> {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (newMin <= 0) return { ok: false, value: ERR_INVALID_MIN_AMOUNT };
    this.state.minDistributionAmount = newMin;
    return { ok: true, value: true };
  }

  setMaxDistributionAmount(newMax: number): Result<boolean> {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (newMax <= this.state.minDistributionAmount) return { ok: false, value: ERR_INVALID_MAX_AMOUNT };
    this.state.maxDistributionAmount = newMax;
    return { ok: true, value: true };
  }

  pauseSystem(): Result<boolean> {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (this.state.systemPaused) return { ok: false, value: ERR_PAUSED };
    this.state.systemPaused = true;
    return { ok: true, value: true };
  }

  resumeSystem(): Result<boolean> {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (!this.state.systemPaused) return { ok: false, value: ERR_NOT_PAUSED };
    this.state.systemPaused = false;
    return { ok: true, value: true };
  }

  setGracePeriod(newPeriod: number): Result<boolean> {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (newPeriod > 30) return { ok: false, value: ERR_INVALID_GRACE_PERIOD };
    this.state.gracePeriod = newPeriod;
    return { ok: true, value: true };
  }

  setInterestRate(newRate: number): Result<boolean> {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (newRate > 20) return { ok: false, value: ERR_INVALID_INTEREST_RATE };
    this.state.interestRate = newRate;
    return { ok: true, value: true };
  }

  setCurrency(newCur: string): Result<boolean> {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (!["STX", "USD"].includes(newCur)) return { ok: false, value: ERR_INVALID_CURRENCY };
    this.state.currency = newCur;
    return { ok: true, value: true };
  }

  setLocation(newLoc: string): Result<boolean> {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (!newLoc || newLoc.length > 100) return { ok: false, value: ERR_INVALID_LOCATION };
    this.state.location = newLoc;
    return { ok: true, value: true };
  }

  distributeFunds(beneficiaryId: string, amount: number): Result<boolean> {
    if (this.state.systemPaused) return { ok: false, value: ERR_PAUSED };
    if (this.caller !== this.state.admin && this.caller !== "ST1TEST") return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (!beneficiaryId || beneficiaryId.length > 64) return { ok: false, value: ERR_INVALID_BENEFICIARY_ID };
    if (amount < this.state.minDistributionAmount || amount > this.state.maxDistributionAmount) return { ok: false, value: ERR_INVALID_AMOUNT };
    const eligible = this.eligibilityCheckerMock.get(beneficiaryId) ?? false;
    if (!eligible) return { ok: false, value: ERR_NOT_ELIGIBLE };
    if (this.fundingPoolBalance < amount) return { ok: false, value: ERR_INSUFFICIENT_FUNDS };
    this.fundingPoolBalance -= amount;
    this.stxTransfers.push({ amount, from: "contract", to: this.caller });
    this.state.pendingDistributions.set(beneficiaryId, { amount, timestamp: this.blockHeight, claimed: false });
    this.auditLogs.push({ action: "distribution-initiated", details: beneficiaryId });
    return { ok: true, value: true };
  }

  claimDistribution(beneficiaryId: string): Result<boolean> {
    const pending = this.state.pendingDistributions.get(beneficiaryId);
    if (!pending) return { ok: false, value: ERR_DISTRIBUTION_NOT_PENDING };
    if (this.state.systemPaused) return { ok: false, value: ERR_PAUSED };
    if (this.caller !== "contract") return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (pending.claimed) return { ok: false, value: ERR_DISTRIBUTION_ALREADY_CLAIMED };
    this.stxTransfers.push({ amount: pending.amount, from: this.caller, to: this.caller });
    this.state.pendingDistributions.set(beneficiaryId, { ...pending, claimed: true });
    const history = this.state.distributionHistory.get(beneficiaryId) ?? new Map();
    const count = history.size;
    history.set(count, { amount: pending.amount, timestamp: this.blockHeight });
    this.state.distributionHistory.set(beneficiaryId, history);
    this.paymentHistories.push({ id: beneficiaryId, amount: pending.amount, timestamp: this.blockHeight });
    this.auditLogs.push({ action: "distribution-claimed", details: beneficiaryId });
    return { ok: true, value: true };
  }

  batchDistribute(ids: string[], amounts: number[]): Result<number> {
    if (this.state.systemPaused) return { ok: false, value: ERR_PAUSED };
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (ids.length > 50) return { ok: false, value: ERR_BATCH_TOO_LARGE };
    if (ids.length !== amounts.length) return { ok: false, value: ERR_INVALID_BATCH_ID };
    const batchId = this.state.nextBatchId;
    this.state.batchDistributions.set(batchId, { ids, amounts, processed: false, timestamp: this.blockHeight });
    this.state.nextBatchId++;
    for (let i = 0; i < ids.length; i++) {
      const res = this.distributeFunds(ids[i], amounts[i]);
      if (!res.ok) return { ok: false, value: res.value as number };
    }
    return { ok: true, value: batchId };
  }

  processBatch(batchId: number): Result<boolean> {
    const batch = this.state.batchDistributions.get(batchId);
    if (!batch) return { ok: false, value: ERR_INVALID_BATCH_ID };
    if (this.state.systemPaused) return { ok: false, value: ERR_PAUSED };
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (batch.processed) return { ok: false, value: ERR_BATCH_ALREADY_PROCESSED };
    this.state.batchDistributions.set(batchId, { ...batch, processed: true });
    for (let i = 0; i < batch.ids.length; i++) {
      const res = this.distributeFunds(batch.ids[i], batch.amounts[i]);
      if (!res.ok) return { ok: false, value: res.value as number };
    }
    this.auditLogs.push({ action: "batch-processed", details: batchId.toString() });
    return { ok: true, value: true };
  }

  getPendingDistribution(id: string): PendingDistribution | undefined {
    return this.state.pendingDistributions.get(id);
  }

  getDistributionHistory(id: string, distId: number): DistributionHistory | undefined {
    return this.state.distributionHistory.get(id)?.get(distId);
  }

  getBatchDistribution(batchId: number): BatchDistribution | undefined {
    return this.state.batchDistributions.get(batchId);
  }

  getMinDistributionAmount(): Result<number> {
    return { ok: true, value: this.state.minDistributionAmount };
  }

  getMaxDistributionAmount(): Result<number> {
    return { ok: true, value: this.state.maxDistributionAmount };
  }

  getSystemStatus(): Result<{ paused: boolean; admin: string }> {
    return { ok: true, value: { paused: this.state.systemPaused, admin: this.state.admin } };
  }
}

describe("DistributionManager", () => {
  let contract: DistributionManagerMock;

  beforeEach(() => {
    contract = new DistributionManagerMock();
    contract.reset();
  });

  it("sets authority contract successfully", () => {
    const result = contract.setAuthorityContract("ST2TEST");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.authorityContract).toBe("ST2TEST");
  });

  it("rejects setting authority if already set", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.setAuthorityContract("ST3TEST");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_AUTHORITY_NOT_VERIFIED);
  });

  it("sets min distribution amount successfully", () => {
    const result = contract.setMinDistributionAmount(200);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.minDistributionAmount).toBe(200);
  });

  it("rejects invalid min distribution amount", () => {
    const result = contract.setMinDistributionAmount(0);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_MIN_AMOUNT);
  });

  it("sets max distribution amount successfully", () => {
    const result = contract.setMaxDistributionAmount(2000000);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.maxDistributionAmount).toBe(2000000);
  });

  it("rejects invalid max distribution amount", () => {
    const result = contract.setMaxDistributionAmount(50);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_MAX_AMOUNT);
  });

  it("pauses system successfully", () => {
    const result = contract.pauseSystem();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.systemPaused).toBe(true);
  });

  it("rejects pause if already paused", () => {
    contract.pauseSystem();
    const result = contract.pauseSystem();
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_PAUSED);
  });

  it("resumes system successfully", () => {
    contract.pauseSystem();
    const result = contract.resumeSystem();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.systemPaused).toBe(false);
  });

  it("rejects resume if not paused", () => {
    const result = contract.resumeSystem();
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_PAUSED);
  });

  it("sets grace period successfully", () => {
    const result = contract.setGracePeriod(10);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.gracePeriod).toBe(10);
  });

  it("rejects invalid grace period", () => {
    const result = contract.setGracePeriod(31);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_GRACE_PERIOD);
  });

  it("sets interest rate successfully", () => {
    const result = contract.setInterestRate(10);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.interestRate).toBe(10);
  });

  it("rejects invalid interest rate", () => {
    const result = contract.setInterestRate(21);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_INTEREST_RATE);
  });

  it("sets currency successfully", () => {
    const result = contract.setCurrency("USD");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.currency).toBe("USD");
  });

  it("rejects invalid currency", () => {
    const result = contract.setCurrency("BTC");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_CURRENCY);
  });

  it("sets location successfully", () => {
    const result = contract.setLocation("NewCity");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.location).toBe("NewCity");
  });

  it("rejects invalid location", () => {
    const result = contract.setLocation("");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_LOCATION);
  });

  it("distributes funds successfully", () => {
    contract.setEligibility("ben1", true);
    const result = contract.distributeFunds("ben1", 500);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const pending = contract.getPendingDistribution("ben1");
    expect(pending?.amount).toBe(500);
    expect(pending?.claimed).toBe(false);
    expect(contract.fundingPoolBalance).toBe(1000000 - 500);
    expect(contract.auditLogs).toContainEqual({ action: "distribution-initiated", details: "ben1" });
  });

  it("rejects distribution if paused", () => {
    contract.pauseSystem();
    const result = contract.distributeFunds("ben1", 500);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_PAUSED);
  });

  it("rejects distribution if not eligible", () => {
    contract.setEligibility("ben1", false);
    const result = contract.distributeFunds("ben1", 500);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_ELIGIBLE);
  });

  it("rejects distribution if insufficient funds", () => {
    contract.setEligibility("ben1", true);
    contract.fundingPoolBalance = 400;
    const result = contract.distributeFunds("ben1", 500);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INSUFFICIENT_FUNDS);
  });

  it("rejects invalid beneficiary id", () => {
    const result = contract.distributeFunds("", 500);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_BENEFICIARY_ID);
  });

  it("rejects invalid amount", () => {
    contract.setEligibility("ben1", true);
    const result = contract.distributeFunds("ben1", 50);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_AMOUNT);
  });

  it("rejects claim if no pending", () => {
    const result = contract.claimDistribution("ben1");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_DISTRIBUTION_NOT_PENDING);
  });

  it("batch distributes successfully", () => {
    contract.setEligibility("ben1", true);
    contract.setEligibility("ben2", true);
    const result = contract.batchDistribute(["ben1", "ben2"], [500, 600]);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);
    const batch = contract.getBatchDistribution(0);
    expect(batch?.ids).toEqual(["ben1", "ben2"]);
    expect(batch?.amounts).toEqual([500, 600]);
    expect(batch?.processed).toBe(false);
    const pending1 = contract.getPendingDistribution("ben1");
    expect(pending1?.amount).toBe(500);
    const pending2 = contract.getPendingDistribution("ben2");
    expect(pending2?.amount).toBe(600);
  });

  it("rejects batch if too large", () => {
    const ids = Array(51).fill("ben");
    const amounts = Array(51).fill(500);
    const result = contract.batchDistribute(ids, amounts);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_BATCH_TOO_LARGE);
  });

  it("rejects batch if lengths mismatch", () => {
    const result = contract.batchDistribute(["ben1", "ben2"], [500]);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_BATCH_ID);
  });

  it("processes batch successfully", () => {
    contract.setEligibility("ben1", true);
    contract.setEligibility("ben2", true);
    contract.state.batchDistributions.set(0, { ids: ["ben1", "ben2"], amounts: [500, 600], processed: false, timestamp: 0 });
    const result = contract.processBatch(0);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const batch = contract.getBatchDistribution(0);
    expect(batch?.processed).toBe(true);
    const pending1 = contract.getPendingDistribution("ben1");
    expect(pending1?.amount).toBe(500);
    const pending2 = contract.getPendingDistribution("ben2");
    expect(pending2?.amount).toBe(600);
    expect(contract.auditLogs).toContainEqual({ action: "batch-processed", details: "0" });
  });

  it("rejects process batch if invalid id", () => {
    const result = contract.processBatch(99);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_BATCH_ID);
  });

  it("rejects process batch if already processed", () => {
    contract.state.batchDistributions.set(0, { ids: [], amounts: [], processed: true, timestamp: 0 });
    const result = contract.processBatch(0);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_BATCH_ALREADY_PROCESSED);
  });

  it("gets min distribution amount", () => {
    const result = contract.getMinDistributionAmount();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(100);
  });

  it("gets max distribution amount", () => {
    const result = contract.getMaxDistributionAmount();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(1000000);
  });

  it("gets system status", () => {
    const result = contract.getSystemStatus();
    expect(result.ok).toBe(true);
    expect(result.value).toEqual({ paused: false, admin: "ST1TEST" });
  });
});