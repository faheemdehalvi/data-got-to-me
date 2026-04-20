/**
 * RFM (Recency, Frequency, Monetary) Scoring Module
 * 
 * Converts raw customer transaction data into:
 * - R: Days since last purchase (Recency)
 * - F: Number of transactions (Frequency)
 * - M: Total spend (Monetary)
 * - RFM Score: Normalized 0-100 composite score
 */

export interface RFMMetrics {
  customerId: string;
  recency: number; // days since last purchase
  frequency: number; // count of transactions
  monetary: number; // total spend
}

export interface RFMScores extends RFMMetrics {
  recencyScore: number; // 0-100 (lower recency = higher score)
  frequencyScore: number; // 0-100 (higher frequency = higher score)
  monetaryScore: number; // 0-100 (higher monetary = higher score)
  rfmScore: number; // 0-100 (composite score)
  percentile: 'high' | 'mid' | 'low'; // Bucket
}

export interface RFMBucket {
  customerId: string;
  bucket: 'high' | 'mid' | 'low';
  rfmScore: number;
  metrics: RFMMetrics;
}

/**
 * Calculate RFM metrics from transaction data
 */
export function calculateRFMMetrics(
  transactions: Array<{
    customerId: string;
    date: string | Date;
    amount: number;
  }>,
  referenceDate: Date = new Date()
): Map<string, RFMMetrics> {
  const metricsMap = new Map<string, RFMMetrics>();

  // Group by customer
  const customerTransactions = new Map<string, typeof transactions>();
  for (const tx of transactions) {
    if (!customerTransactions.has(tx.customerId)) {
      customerTransactions.set(tx.customerId, []);
    }
    customerTransactions.get(tx.customerId)!.push(tx);
  }

  // Calculate metrics per customer
  for (const [customerId, txs] of customerTransactions) {
    // Recency: days since last purchase
    const lastTx = txs.reduce((latest, current) => {
      const latestDate = new Date(latest.date);
      const currentDate = new Date(current.date);
      return currentDate > latestDate ? current : latest;
    });
    const lastPurchaseDate = new Date(lastTx.date);
    const recency = Math.floor(
      (referenceDate.getTime() - lastPurchaseDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    // Frequency: number of transactions
    const frequency = txs.length;

    // Monetary: total spend
    const monetary = txs.reduce((sum, tx) => sum + tx.amount, 0);

    metricsMap.set(customerId, {
      customerId,
      recency,
      frequency,
      monetary,
    });
  }

  return metricsMap;
}

/**
 * Normalize RFM metrics to 0-100 scores
 */
export function calculateRFMScores(
  metricsMap: Map<string, RFMMetrics>
): Map<string, RFMScores> {
  if (metricsMap.size === 0) {
    return new Map();
  }

  const metricsArray = Array.from(metricsMap.values());

  // Calculate percentiles for normalization
  const recencies = metricsArray.map(m => m.recency).sort((a, b) => a - b);
  const frequencies = metricsArray.map(m => m.frequency).sort((a, b) => a - b);
  const monetaries = metricsArray.map(m => m.monetary).sort((a, b) => a - b);

  const getPercentile = (value: number, sortedArray: number[]): number => {
    const index = sortedArray.findIndex(v => v >= value);
    if (index === -1) return 100;
    return Math.round((index / sortedArray.length) * 100);
  };

  const scoresMap = new Map<string, RFMScores>();

  for (const metrics of metricsArray) {
    // Recency: lower is better (more recent)
    // Convert to 0-100 where 100 = most recent
    const recencyPercentile = getPercentile(metrics.recency, recencies);
    const recencyScore = 100 - recencyPercentile;

    // Frequency: higher is better
    const frequencyScore = getPercentile(metrics.frequency, frequencies);

    // Monetary: higher is better
    const monetaryScore = getPercentile(metrics.monetary, monetaries);

    // Composite RFM score (equal weight: 1/3 each)
    const rfmScore = Math.round(
      (recencyScore + frequencyScore + monetaryScore) / 3
    );

    // Determine percentile bucket
    let percentile: 'high' | 'mid' | 'low';
    if (rfmScore >= 66) {
      percentile = 'high';
    } else if (rfmScore >= 33) {
      percentile = 'mid';
    } else {
      percentile = 'low';
    }

    scoresMap.set(metrics.customerId, {
      ...metrics,
      recencyScore,
      frequencyScore,
      monetaryScore,
      rfmScore,
      percentile,
    });
  }

  return scoresMap;
}

/**
 * Convert RFM scores to segment buckets
 */
export function rfmScoresToBuckets(
  scoresMap: Map<string, RFMScores>
): RFMBucket[] {
  return Array.from(scoresMap.values()).map(score => ({
    customerId: score.customerId,
    bucket: score.percentile,
    rfmScore: score.rfmScore,
    metrics: {
      customerId: score.customerId,
      recency: score.recency,
      frequency: score.frequency,
      monetary: score.monetary,
    },
  }));
}

/**
 * Get RFM summary statistics
 */
export function getRFMSummary(scoresMap: Map<string, RFMScores>) {
  const scores = Array.from(scoresMap.values());

  if (scores.length === 0) {
    return {
      totalCustomers: 0,
      highValue: 0,
      midValue: 0,
      lowValue: 0,
      avgRecency: 0,
      avgFrequency: 0,
      avgMonetary: 0,
    };
  }

  const highValue = scores.filter(s => s.percentile === 'high').length;
  const midValue = scores.filter(s => s.percentile === 'mid').length;
  const lowValue = scores.filter(s => s.percentile === 'low').length;

  const avgRecency = Math.round(
    scores.reduce((sum, s) => sum + s.recency, 0) / scores.length
  );
  const avgFrequency = Math.round(
    scores.reduce((sum, s) => sum + s.frequency, 0) / scores.length
  );
  const avgMonetary = Math.round(
    scores.reduce((sum, s) => sum + s.monetary, 0) / scores.length * 100
  ) / 100;

  return {
    totalCustomers: scores.length,
    highValue,
    midValue,
    lowValue,
    avgRecency,
    avgFrequency,
    avgMonetary,
  };
}
