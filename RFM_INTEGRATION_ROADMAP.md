# RFM Integration Roadmap

## Overview
This document outlines how to inject RFM (Recency, Frequency, Monetary) scoring and action-based decision making into the Data-Gravity pipeline. This transforms the system from "ML clustering dashboard" to "AI Agent Decision Engine."

---

## Phase 1: RFM Scoring ✅ COMPLETE

### New Modules Created
1. **lib/pipeline/rfm.ts**
   - `calculateRFMMetrics()` - Extract R/F/M from transactions
   - `calculateRFMScores()` - Normalize to 0-100 scores
   - `rfmScoresToBuckets()` - Segment customers into high/mid/low
   - `getRFMSummary()` - Get summary statistics

2. **lib/pipeline/segment-labels.ts**
   - `getSegmentLabel()` - Map RFM → human-readable segment names
   - Predefined 9 segment archetypes with business context
   - Colors and recommendations for each segment

3. **lib/pipeline/action-engine.ts**
   - `generateSegmentActions()` - Create actionable recommendations
   - ROI estimation per action
   - Channel selection (email, SMS, call, etc.)
   - Message templates for each segment

---

## Phase 2: Integrate RFM into Pipeline

### Step 1: Detect Transaction Data in Metadata
**File**: `lib/pipeline/stages.ts` → `buildMetadata()`

**Goal**: Identify if dataset contains transaction-like data (dates + amounts)

```typescript
// In buildMetadata(), after creating metadata:
export const detectTransactionSchema = (metadata: MetadataArtifact) => {
  // Check if we have:
  // - Date/datetime column(s)
  // - Numeric amount column(s)
  // - Customer ID column(s)
  const hasDate = metadata.schemaSummary.columns.some(c => 
    c.inferredType === 'datetime'
  );
  const hasAmount = metadata.schemaSummary.columns.some(c =>
    c.name.toLowerCase().includes('amount') || 
    c.name.toLowerCase().includes('price') ||
    c.name.toLowerCase().includes('monetary')
  );
  const hasCustomerId = metadata.schemaSummary.columns.some(c =>
    c.name.toLowerCase().includes('customer') ||
    c.name.toLowerCase().includes('id')
  );
  
  return { hasDate, hasAmount, hasCustomerId };
};
```

### Step 2: Extract RFM Features in Training
**File**: `lib/pipeline/stages.ts` → `buildTraining()` (clustering section)

**Goal**: Calculate RFM metrics and add as features

```typescript
// In buildTraining() clustering section, after feature extraction:
import { calculateRFMMetrics, calculateRFMScores } from '@/lib/pipeline/rfm';

// Extract transaction data if available
const hasTransactionData = rows.some(r => 
  r['Date'] || r['date'] || r['InvoiceDate'] 
);

let rfmScores: Map<string, any> | null = null;
if (hasTransactionData && rows.length > 100) {
  try {
    // Extract transactions from rows
    const transactions = rows
      .filter(r => r['customer_id'] && r['date'] && r['amount'])
      .map(r => ({
        customerId: String(r['customer_id']),
        date: new Date(r['date']),
        amount: Number(r['amount']) || 0
      }));
    
    if (transactions.length > 0) {
      const rfmMetrics = calculateRFMMetrics(transactions);
      rfmScores = calculateRFMScores(rfmMetrics);
      
      // Add RFM scores as features
      const rfmFeatures = Array.from(rfmScores.entries()).map(([custId, scores]) => ({
        customer_id: custId,
        recency_score: scores.recencyScore,
        frequency_score: scores.frequencyScore,
        monetary_score: scores.monetaryScore,
        rfm_score: scores.rfmScore,
      }));
    }
  } catch (e) {
    console.log('RFM extraction skipped:', e);
  }
}
```

### Step 3: Update Segment Labeling in Training
**File**: `lib/pipeline/stages.ts` → `buildTraining()` (clustering section)

**Goal**: Replace generic "Cluster 1" with RFM-aware business names

```typescript
import { getSegmentLabel } from '@/lib/pipeline/segment-labels';

// After clustering, update segment names:
const rawSegments = Array.from({ length: k }, (_, i) => {
  const size = clusterSizes[i];
  
  // Calculate RFM components for this cluster
  const recencyScore = // calculate from cluster points
  const frequencyScore = // calculate from cluster points
  const monetaryScore = // calculate from cluster points
  const rfmScore = // composite score
  
  // Get human-readable label
  const label = getSegmentLabel(
    rfmScore,
    recencyScore,
    frequencyScore,
    monetaryScore,
    rfmScore >= 66 ? 'high' : rfmScore >= 33 ? 'mid' : 'low'
  );
  
  return {
    segmentId: label.id,
    name: label.name,  // "VIP Customers" instead of "Cluster 1"
    description: label.description,
    recommendation: label.recommendation,
    size,
    // ... other fields
  };
});
```

### Step 4: Generate Actions in Strategy
**File**: `lib/pipeline/stages.ts` → `buildStrategy()`

**Goal**: Use action engine to generate specific, actionable recommendations

```typescript
import { generateActionPlan } from '@/lib/pipeline/action-engine';

// In buildStrategy(), after getting segment context:
// Calculate total revenue from data
const totalRevenue = estimateRevenue(training.segments, metadata);

// Generate actions for each segment
const actionPlan = generateActionPlan(
  training.segments.map(seg => ({
    segmentId: seg.segmentId,
    segmentName: seg.name,
    rfmScore: seg.rfmScore ?? 50,
    recencyScore: seg.recencyScore ?? 50,
    frequencyScore: seg.frequencyScore ?? 50,
    monetaryScore: seg.monetaryScore ?? 50,
    size: seg.size,
  })),
  totalRevenue
);

// Return actions alongside strategies
return {
  ...strategyResult,
  actions: actionPlan,
};
```

---

## Phase 3: Update Types for Actions

**File**: `lib/pipeline/types.ts`

Add new types:

```typescript
export interface SegmentAction {
  segmentId: string;
  segmentName: string;
  action: string;
  channel: 'email' | 'sms' | 'push' | 'direct_mail' | 'call';
  priority: 'critical' | 'high' | 'medium' | 'low';
  expectedImpact: string;
  reasoning: string;
  message: string;
  offer?: string;
  urgency: number;
  estimatedRoi: number;
}

export interface StrategyArtifact {
  // ... existing fields
  actions?: SegmentAction[];
}
```

---

## Phase 4: Create RFM Integration Test

**File**: `lib/pipeline/test-rfm.ts`

```typescript
import { calculateRFMMetrics, calculateRFMScores, getRFMSummary } from '@/lib/pipeline/rfm';
import { getSegmentLabel } from '@/lib/pipeline/segment-labels';
import { generateSegmentActions } from '@/lib/pipeline/action-engine';

export async function testRFMIntegration() {
  // Sample transactions
  const transactions = [
    { customerId: '1', date: '2024-01-15', amount: 100 },
    { customerId: '1', date: '2024-02-20', amount: 150 },
    { customerId: '1', date: '2024-04-10', amount: 200 },
    { customerId: '2', date: '2023-12-01', amount: 50 },
    { customerId: '2', date: '2024-01-05', amount: 60 },
    { customerId: '3', date: '2024-04-01', amount: 500 },
  ];

  // Calculate RFM
  const metrics = calculateRFMMetrics(transactions);
  const scores = calculateRFMScores(metrics);
  const summary = getRFMSummary(scores);

  console.log('RFM Summary:', summary);

  // Get segment labels
  for (const [custId, rfm] of scores) {
    const label = getSegmentLabel(
      rfm.rfmScore,
      rfm.recencyScore,
      rfm.frequencyScore,
      rfm.monetaryScore,
      rfm.percentile
    );
    console.log(`${custId}: ${label.name}`);
  }

  // Generate action
  const action = generateSegmentActions(
    'vip_customers',
    'VIP Customers',
    85,
    90,
    85,
    80,
    100,
    100000
  );
  console.log('Action:', action);
}
```

---

## Phase 5: API Integration

### New API Endpoints

**GET `/api/pipeline/runs/{runId}/rfm`**
Returns RFM summary + segment actions

**GET `/api/pipeline/runs/{runId}/actions`**
Returns action plan for each segment

---

## Phase 6: Frontend Updates (Next Steps)

### Update Dashboard Components
1. **Remove** PCA scatter plot from main view (keep as toggle)
2. **Add** action cards showing:
   - Segment name (e.g., "VIP Customers")
   - Size + revenue opportunity
   - Recommended action + channel
   - Expected ROI
   - "Generate Campaign" button

### New Page: Actions
```
/dashboard/clusters/{runId}/actions
├─ Action Summary
│  ├─ Total segments: 3
│  └─ Total opportunity: $125,000
├─ Segment Cards
│  ├─ VIP Customers: $48,000 opportunity → "Run VIP program"
│  ├─ At-Risk Spenders: $32,000 opportunity → "Win-back campaign"
│  └─ Low Value: $12,000 opportunity → "Nurture sequence"
└─ Campaign Generator (button → run campaign)
```

---

## Integration Checklist

- [ ] Implement RFM scoring module (✅ Done)
- [ ] Create segment labeling logic (✅ Done)
- [ ] Build action engine (✅ Done)
- [ ] Update metadata to detect transactions
- [ ] Extract RFM in training stage
- [ ] Update segment names with labels
- [ ] Generate actions in strategy stage
- [ ] Update types for SegmentAction
- [ ] Create RFM API endpoints
- [ ] Update frontend to show actions
- [ ] Remove ML terminology from UI
- [ ] Add agent simulation mode
- [ ] Prepare demo dataset
- [ ] Create demo walkthrough script

---

## Implementation Priority

**IMMEDIATE** (this session):
1. Update strategy generation to use action engine
2. Add RFM segment labeling
3. Update types

**SHORT-TERM** (next):
1. Create API endpoints for actions
2. Update frontend UI

**MEDIUM-TERM** (polish):
1. Agent simulation mode
2. Demo dataset + walkthrough

---

## Code Example: Full Integration

```typescript
// In stages.ts buildStrategy():
import { generateActionPlan } from '@/lib/pipeline/action-engine';
import { getSegmentLabel } from '@/lib/pipeline/segment-labels';

export const buildStrategy = async (
  training: TrainingArtifact,
  insights: InsightArtifact,
  metadata: MetadataArtifact,
  datasetName: string,
  inputVersion: string,
  tracker: BudgetTracker,
): Promise<StrategyArtifact> => {
  const taskType = training.taskType ?? "clustering";
  const segments = training.segments ?? [];

  // If clustering, use RFM-aware labels
  if (taskType === "clustering") {
    segments.forEach(seg => {
      if (seg.rfmScore !== undefined) {
        const label = getSegmentLabel(
          seg.rfmScore,
          seg.recencyScore ?? 50,
          seg.frequencyScore ?? 50,
          seg.monetaryScore ?? 50,
          seg.rfmScore >= 66 ? 'high' : seg.rfmScore >= 33 ? 'mid' : 'low'
        );
        seg.name = label.name;
        seg.description = label.description;
      }
    });
  }

  // Generate action plan
  const totalRevenue = estimateRevenue(segments);
  const actions = generateActionPlan(
    segments.map(s => ({
      segmentId: s.segmentId,
      segmentName: s.name,
      rfmScore: s.rfmScore ?? 50,
      recencyScore: s.recencyScore ?? 50,
      frequencyScore: s.frequencyScore ?? 50,
      monetaryScore: s.monetaryScore ?? 50,
      size: s.size,
    })),
    totalRevenue
  );

  // ... rest of strategy generation ...

  return {
    artifactVersion: "v1",
    inputVersion,
    outputVersion: createHash("sha256")...digest("hex").slice(0, 12),
    narrative,
    segments: strategyResult?.segments ?? [],
    recommendations: strategyResult?.recommendations ?? [],
    actions: actions,  // ADD THIS
    businessProfile: profileResult,
  };
};
```

---

## Testing

Run with realistic data:
- **Input**: E-commerce transaction history (customer_id, date, amount)
- **Expected**: Segments like "VIP Customers", "At-Risk Spenders"
- **Output**: Specific actions with ROI estimates

Example dataset structure:
```csv
customer_id,date,amount,product
C001,2024-01-15,150,Widget
C001,2024-02-20,200,Gadget
C002,2024-04-10,50,Widget
```
