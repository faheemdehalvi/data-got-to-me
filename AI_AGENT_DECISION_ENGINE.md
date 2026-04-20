# AI Agent Decision Engine - Implementation Summary

## 🎯 The Vision
Transform Data-Gravity from a **"ML clustering dashboard"** to an **"AI Agent Decision Engine for CRM"** that outputs clear, actionable recommendations for each customer segment.

---

## ✅ Phase 1: COMPLETE - Core Modules Built

### What Was Created

#### 1. **RFM Scoring Module** (`lib/pipeline/rfm.ts`)
Calculates customer value from transactional data:
- **R (Recency)**: Days since last purchase
- **F (Frequency)**: Number of transactions
- **M (Monetary)**: Total spend
- **Output**: Normalized 0-100 scores + percentile buckets (High/Mid/Low)

**Key Functions**:
```typescript
calculateRFMMetrics() → Map<customerId, {recency, frequency, monetary}>
calculateRFMScores() → Map<customerId, {r/f/m scores + composite score}>
rfmScoresToBuckets() → Array of {customerId, bucket, rfmScore}
getRFMSummary() → {totalCustomers, highValue, midValue, lowValue, ...}
```

**Why This Matters**: RFM replaces generic "engagement scores" with proven business metrics that correlate to retention and lifetime value.

---

#### 2. **Segment Labeling Module** (`lib/pipeline/segment-labels.ts`)
Maps RFM metrics to 9 business-friendly segment archetypes:

| Segment ID | Name | Description | Recommendation |
|-----------|------|-------------|-----------------|
| vip_customers | VIP Customers | Loyal, frequent, high-spending | VIP treatment, exclusive offers |
| high_value_at_risk | High Value At Risk | Big spenders, infrequent | Personal outreach, premium offers |
| at_risk_spenders | At-Risk High Spenders | Used to spend well, now inactive | Win-back campaign, special discount |
| regular_customers | Regular Customers | Consistent, moderate spend | Retention focus, cross-sell |
| engaged_budget_conscious | Engaged Budget Conscious | Frequent, low spend | Volume incentives, bulk discounts |
| at_risk_regular | At-Risk Regular Customers | Previously consistent, now declining | Re-engagement campaign |
| churned_customers | Churned Customers | Inactive, minimal history | Low-cost win-back or deprioritize |
| new_low_value | New Low-Spenders | Recently active but low spend | Educational nurture, repeat incentive |
| low_value_users | Low Value Users | Minimal engagement/spend | Automated sequences, deprioritize |

**Key Function**:
```typescript
getSegmentLabel(rfmScore, recencyScore, frequencyScore, monetaryScore, percentile)
→ {id, name, description, recommendation, color}
```

**Why This Matters**: Business stakeholders immediately understand what each segment means without ML jargon.

---

#### 3. **Action Engine** (`lib/pipeline/action-engine.ts`)
Generates specific, actionable recommendations for each segment:

```typescript
{
  segmentId: "at_risk_spenders",
  segmentName: "At-Risk High Spenders",
  action: "Win-back campaign with 20% discount within 48 hours",
  channel: "email",
  priority: "critical",
  expectedImpact: "+12% re-engagement, +$8,000 recovery revenue",
  reasoning: "These customers haven't purchased in 30+ days but previously had high spend. They likely switched competitors. Aggressive win-back is cost-effective.",
  message: "We miss you, {{name}}! It's been a while. Here's 20% off your next order—just for you. Valid for 48 hours.",
  offer: "20% discount code (expires 48 hours)",
  urgency: 10,
  estimatedRoi: 12
}
```

**Key Function**:
```typescript
generateSegmentActions(segmentId, segmentName, rfmScore, ..., totalRevenue)
→ SegmentAction {action, channel, reasoning, message, offer, roi, ...}
```

**Why This Matters**: Every output includes WHY the decision was made + exact message to send. This builds trust and enables automation.

---

## 🔗 Phase 2: NEXT - Integration with Pipeline

### What Needs to Happen

#### Step 1: Update `buildStrategy()` in `lib/pipeline/stages.ts`
**Goal**: Instead of generic LLM strategy, use our RFM-aware labels and actions

**Current Flow**:
```
buildStrategy() 
  → calls LLM 
  → LLM returns generic suggestions
  → "Upsell to high-value customers"
```

**New Flow**:
```
buildStrategy()
  → for each segment, call getSegmentLabel() + generateSegmentActions()
  → returns specific, data-driven actions
  → "At-Risk High Spenders: Win-back with 20% discount within 48 hours"
```

**Implementation** (pseudocode):
```typescript
// In buildStrategy(), after clustering:
import { getSegmentLabel } from '@/lib/pipeline/segment-labels';
import { generateActionPlan } from '@/lib/pipeline/action-engine';

// Update segment names with RFM labels
const labeledSegments = training.segments.map(seg => {
  const label = getSegmentLabel(
    seg.rfmScore || 50,
    seg.recencyScore || 50,
    seg.frequencyScore || 50,
    seg.monetaryScore || 50,
    seg.percentile || 'mid'
  );
  
  return {
    ...seg,
    name: label.name,
    description: label.description,
  };
});

// Generate actions
const actions = generateActionPlan(labeledSegments, totalRevenue);

return {
  ...strategy,
  actions: actions,  // NEW
  segments: labeledSegments,
};
```

---

#### Step 2: Create API Endpoints
**Goal**: Make actions accessible to frontend + agents

**Endpoints**:
```
GET /api/pipeline/runs/{runId}/actions
→ Returns action plan for each segment

GET /api/pipeline/runs/{runId}/actions/{segmentId}
→ Returns detailed action for specific segment

POST /api/pipeline/runs/{runId}/actions/{segmentId}/execute
→ Simulates executing action (for demo)
```

**Response Format**:
```json
{
  "runId": "abc123",
  "timestamp": "2024-04-20T10:00:00Z",
  "actions": [
    {
      "segmentId": "vip_customers",
      "segmentName": "VIP Customers",
      "action": "Exclusive VIP loyalty program + early access",
      "channel": "email",
      "priority": "high",
      "expectedImpact": "+18% retention, +$15,000 incremental revenue",
      "reasoning": "These customers generate 40% of revenue. Exclusive treatment keeps them engaged.",
      "message": "You're in our VIP circle! Get exclusive early access...",
      "offer": "20% loyalty bonus",
      "urgency": 8,
      "estimatedRoi": 18
    },
    // ... more actions ...
  ],
  "summary": {
    "totalSegments": 3,
    "totalOpportunity": "$125,000",
    "highPriorityActions": 2,
    "estimatedAggregateRoi": 42
  }
}
```

---

#### Step 3: Update Frontend UI
**Goal**: Show actions, not ML metrics

**Current UI**:
```
❌ Cluster Scatter Plot (PCA 2D)
❌ Raw silhouette score
❌ Feature importance bar chart
```

**New UI**:
```
✅ Segment Summary
   "You have 3 customer segments"
   "Biggest opportunity: At-Risk High Spenders ($32k)"

✅ Action Cards (main view)
   ┌─ VIP Customers ────────────────────┐
   │ Size: 3,300 | Revenue: $48,000     │
   │ Status: ✅ 2,850 active            │
   │ Action: VIP loyalty program        │
   │ Expected Impact: +18% retention    │
   │ [View Details] [Generate Campaign] │
   └────────────────────────────────────┘
   
   ┌─ At-Risk High Spenders ────────────┐
   │ Size: 1,240 | Revenue: $32,000     │
   │ Status: ⚠️  Inactive 30+ days     │
   │ Action: Win-back with 20% discount │
   │ Expected Impact: +12% re-engage    │
   │ [View Details] [Generate Campaign] │
   └────────────────────────────────────┘

✅ Execution View
   "Generate Campaign" button
   → Shows email template
   → Confirms send
   → Tracks results
```

---

## 🚀 Phase 3: NEXT - Demo-Ready Features

### Agent Simulation Mode
```
[Toggle] "Run as AI Agent"

When ON:
1. Agent auto-selects top opportunity segment
   "At-Risk High Spenders is the highest ROI opportunity"

2. Agent recommends action
   "Send win-back email with 20% discount"

3. Agent simulates execution
   "Email sent to 1,240 customers"
   "Expected recovery: $8,000 in 30 days"
```

**Why**: Demonstrates that system can run autonomously + plug into agent frameworks.

---

### Demo Dataset
**Requirements**:
- 10K+ customer records
- Transaction history (customer_id, date, amount)
- Obviously different value tiers
- Clear patterns (e.g., some customers haven't bought in 90 days)

**Example Structure**:
```csv
customer_id,date,amount,product,category
C001,2024-01-15,150,Widget,Electronics
C001,2024-02-20,200,Gadget,Electronics
C001,2024-04-10,180,Widget,Electronics
C002,2023-11-05,50,Widget,Electronics
C002,2023-12-15,60,Widget,Electronics
C003,2024-03-01,500,Premium Package,Bundle
C003,2024-03-15,480,Premium Package,Bundle
```

**Expected Output**:
- **C001**: VIP Customers (recent, frequent, high spend)
- **C002**: Churned Customers (old, low spend, inactive)
- **C003**: High Value Customers (high spend, less frequent)

---

## 📊 Full Data Flow

```
┌──────────────────────────────────────────────────────────────┐
│ USER UPLOADS CSV (customer transactions)                     │
└──────────────────┬───────────────────────────────────────────┘
                   │
┌──────────────────▼───────────────────────────────────────────┐
│ PIPELINE STAGE 1: Ingestion + Metadata                       │
│ • Detect transaction schema (date, amount, customer_id)      │
│ • Infer column roles                                         │
└──────────────────┬───────────────────────────────────────────┘
                   │
┌──────────────────▼───────────────────────────────────────────┐
│ PIPELINE STAGE 2: Cleaning                                   │
│ • Handle missing values                                      │
│ • Encode categorical features                                │
│ • Smart feature selection (drop high-cardinality)            │
└──────────────────┬───────────────────────────────────────────┘
                   │
┌──────────────────▼───────────────────────────────────────────┐
│ PIPELINE STAGE 3: Calculate RFM                              │
│ • Extract transactions by customer                           │
│ • Calculate R, F, M metrics                                  │
│ • Normalize to 0-100 scores (NEW!)                           │
│ • Create RFM feature vectors (NEW!)                          │
└──────────────────┬───────────────────────────────────────────┘
                   │
┌──────────────────▼───────────────────────────────────────────┐
│ PIPELINE STAGE 4: Training (Clustering)                      │
│ • Run KMeans on cleaned + RFM features                       │
│ • Calculate segment statistics                               │
│ • Generate 2D PCA projection                                 │
└──────────────────┬───────────────────────────────────────────┘
                   │
┌──────────────────▼───────────────────────────────────────────┐
│ PIPELINE STAGE 5: Labeling (NEW!)                            │
│ • Call getSegmentLabel() for each cluster                    │
│ • Assign human-readable names                                │
│ • Add business context & color                               │
│   "Cluster 1" → "VIP Customers" ✓                            │
└──────────────────┬───────────────────────────────────────────┘
                   │
┌──────────────────▼───────────────────────────────────────────┐
│ PIPELINE STAGE 6: Actions (NEW!)                             │
│ • Call generateSegmentActions() for each segment             │
│ • Generate specific recommendations                          │
│ • Include reasoning, messaging, expected ROI                 │
│   "Send VIP program offer" with "+18% retention"             │
└──────────────────┬───────────────────────────────────────────┘
                   │
┌──────────────────▼───────────────────────────────────────────┐
│ FRONTEND DASHBOARD                                           │
│ • Display action cards (not ML metrics)                      │
│ • Show expected impact + ROI                                 │
│ • Button: "Generate Campaign" or "Run as Agent"              │
│                                                              │
│ EXAMPLE OUTPUT:                                              │
│ ┌─────────────────────────────────────────────┐              │
│ │ VIP Customers                               │              │
│ │ 3,300 customers | $48,000 annual value      │              │
│ │ → VIP loyalty program: +18% retention       │              │
│ │                                             │              │
│ │ At-Risk High Spenders                       │              │
│ │ 1,240 customers | $32,000 at risk           │              │
│ │ → Win-back campaign: +12% recovery          │              │
│ │                                             │              │
│ │ Regular Customers                           │              │
│ │ 2,100 customers | $18,000 potential         │              │
│ │ → Cross-sell: +8% basket size               │              │
│ └─────────────────────────────────────────────┘              │
└──────────────────────────────────────────────────────────────┘
```

---

## 🎬 Demo Script (Practice This)

```
"You upload your customer transaction data.

System analyzes 10,000 customers and segments them by value.

Instead of showing you clusters and dashboards, 
it tells you exactly what to do:

'You have 3,300 VIP customers generating $48,000 annually.
Send them exclusive offers. Expected result: +18% retention.

You have 1,240 high-value customers who haven't bought in 30 days.
Send them a win-back email with 20% discount.
Expected result: +12% recovery rate.

You have 2,100 regular customers. 
Cross-sell complementary products.
Expected result: +8% average order value.'

This isn't a dashboard. It's a decision engine. 
You can plug this directly into your CRM automation 
or use it to instruct your AI agent what to do next."
```

---

## 📋 Next Steps (DO THIS EXACTLY)

### Immediate (This Session)
1. [ ] Update `buildStrategy()` to use action engine
2. [ ] Update types for SegmentAction
3. [ ] Test integration with sample data
4. [ ] Commit to GitHub

### Short-Term (Next Session)
1. [ ] Create API endpoints for `/api/pipeline/runs/{id}/actions`
2. [ ] Update frontend to show action cards
3. [ ] Remove PCA scatter plot from main view
4. [ ] Add "Generate Campaign" button

### Medium-Term
1. [ ] Build agent simulation mode
2. [ ] Create realistic demo dataset
3. [ ] Record demo video

### Long-Term
1. [ ] Polish UI/UX
2. [ ] Add more RFM-based features
3. [ ] Scale to larger datasets

---

## 🧠 Key Insights

### Why This Works
1. **Specificity**: Instead of "improve engagement," users get "send 20% discount within 48 hours"
2. **Trust**: Every action includes reasoning ("because they haven't purchased in 30+ days")
3. **Measurability**: Each action has an expected ROI ("this recovers $8,000")
4. **Actionability**: Users can copy/paste messaging directly into campaigns
5. **Agent-Ready**: Output format is JSON, easy for agents to consume

### Why Abandon PCA/Silhouette
- Business stakeholders don't care about math
- They care about "what to do" + "expected outcome"
- Visualization helps exploration, not decision-making
- Actions solve the problem; metrics describe the problem

---

## 📁 Files Created This Session

```
lib/pipeline/
├── rfm.ts ......................... RFM scoring (NEW)
├── segment-labels.ts .............. Business labeling (NEW)
├── action-engine.ts ............... Decision rules (NEW)
├── stages.ts ...................... NEEDS UPDATES
└── types.ts ....................... NEEDS UPDATES

docs/
├── RFM_INTEGRATION_ROADMAP.md ..... Integration guide (NEW)
└── AI_AGENT_DECISION_ENGINE.md ... This file
```

---

## 💡 Positioning for Outreach

When reaching out to CRM platforms, AI agencies, influencer tools:

```
"I built an AI agent decision engine for CRM.

You upload customer data. 
System tells your agent exactly what to do.
Not dashboards. Actions.

Each segment gets:
- What to do (action)
- Why (reasoning)
- How (message template)
- Impact (expected ROI)

Plugs into any agent framework. 
Works with real customer data.

Want to see it?"
```

---

## 🚀 Success Criteria

You'll know you're on track when:
- ✅ Dashboard shows segment names like "VIP Customers" (not "Cluster 1")
- ✅ Each segment has specific action (not generic strategy)
- ✅ Every action includes reasoning + expected impact
- ✅ UI shows business context, not ML metrics
- ✅ You can toggle "Run as Agent" and it works
- ✅ Demo script is polished and compelling
