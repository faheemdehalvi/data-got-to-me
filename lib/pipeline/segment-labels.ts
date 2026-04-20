/**
 * Segment Labeling Logic
 * 
 * Maps RFM metrics + clusters to human-readable business segment names
 * Provides descriptions and business context for each segment
 */

export interface SegmentLabel {
  id: string;
  name: string;
  description: string;
  recommendation: string;
  color: string;
}

/**
 * Map RFM bucket to segment label
 * 
 * High Value:
 *   - High Recency + High Frequency + High Monetary → "VIP Customers" (loyal, regular buyers)
 *   - High Recency + Mid/Low Frequency + High Monetary → "High Value At Risk" (big spender, but infrequent)
 *   - Low Recency + High Frequency + High Monetary → "At-Risk High Spenders" (used to spend, haven't bought recently)
 * 
 * Mid Value:
 *   - High Recency + Mid Frequency + Mid Monetary → "Regular Customers" (consistent, moderate spend)
 *   - Mid Recency + High Frequency + Mid Monetary → "Engaged Budget Conscious" (frequent, low spend)
 *   - Low Recency + Mid Frequency + Mid Monetary → "At-Risk Regular Customers"
 * 
 * Low Value:
 *   - Any Low Recency + Low Frequency + Low Monetary → "Churned Customers"
 *   - High Recency + Low Frequency + Low Monetary → "New Low-Spenders"
 *   - Any Low Monetary → "Low Value Users"
 */
export function getSegmentLabel(
  rfmScore: number,
  recencyScore: number,
  frequencyScore: number,
  monetaryScore: number,
  rfmPercentile: 'high' | 'mid' | 'low'
): SegmentLabel {
  // High Value Segments
  if (rfmPercentile === 'high') {
    if (recencyScore >= 70 && frequencyScore >= 70 && monetaryScore >= 70) {
      return {
        id: 'vip_customers',
        name: 'VIP Customers',
        description: 'Loyal, frequent, high-spending customers - your best customers',
        recommendation: 'VIP treatment, exclusive offers, personalized service',
        color: '#00D084',
      };
    }

    if (monetaryScore >= 75 && frequencyScore < 50) {
      return {
        id: 'high_value_at_risk',
        name: 'High Value At Risk',
        description:
          'Big spenders but infrequent - high revenue risk if they churn',
        recommendation: 'Personal outreach, premium offers, check-in calls',
        color: '#FFA500',
      };
    }

    if (recencyScore < 50 && frequencyScore >= 70) {
      return {
        id: 'at_risk_spenders',
        name: 'At-Risk High Spenders',
        description: 'Used to buy frequently and spend well, but inactive recently',
        recommendation: 'Win-back campaign, special discount, re-engagement offer',
        color: '#FF6B6B',
      };
    }

    return {
      id: 'high_value_customers',
      name: 'High Value Customers',
      description: 'Good customers with strong engagement and spending',
      recommendation: 'Upsell opportunities, loyalty rewards',
      color: '#4ECDC4',
    };
  }

  // Mid Value Segments
  if (rfmPercentile === 'mid') {
    if (recencyScore >= 60 && frequencyScore >= 50) {
      return {
        id: 'regular_customers',
        name: 'Regular Customers',
        description: 'Consistent, reliable customers with steady engagement',
        recommendation: 'Retention focus, cross-sell, build loyalty program',
        color: '#45B7D1',
      };
    }

    if (frequencyScore >= 70 && monetaryScore < 50) {
      return {
        id: 'engaged_budget_conscious',
        name: 'Engaged Budget Conscious',
        description:
          'Frequent shoppers but lower average order value - price-sensitive',
        recommendation: 'Volume incentives, bulk discounts, value bundling',
        color: '#96CEB4',
      };
    }

    if (recencyScore < 50) {
      return {
        id: 'at_risk_regular',
        name: 'At-Risk Regular Customers',
        description:
          'Previously consistent customers, but becoming inactive recently',
        recommendation: 'Re-engagement campaign, remind about new products',
        color: '#FFB347',
      };
    }

    return {
      id: 'mid_value_customers',
      name: 'Mid Value Customers',
      description: 'Moderate engagement and spending - growth potential',
      recommendation: 'Convert to regular, increase order value',
      color: '#95A5A6',
    };
  }

  // Low Value Segments
  if (recencyScore < 30 && frequencyScore < 30) {
    return {
      id: 'churned_customers',
      name: 'Churned Customers',
      description: 'Inactive for a long time with minimal historical engagement',
      recommendation: 'Win-back campaign or move to passive list',
      color: '#7F8C8D',
    };
  }

  if (recencyScore >= 60 && frequencyScore < 30 && monetaryScore < 30) {
    return {
      id: 'new_low_value',
      name: 'New Low-Spenders',
      description:
        'Recently active but with minimal purchase history - testing customers',
      recommendation: 'Nurture with educational content, incentivize first repeat purchase',
      color: '#BDC3C7',
    };
  }

  return {
    id: 'low_value_users',
    name: 'Low Value Users',
    description: 'Minimal engagement and spending - convert or deprioritize',
    recommendation: 'Low-cost engagement, automated nurture sequences',
    color: '#CCCCCC',
  };
}

/**
 * Get all possible segment labels
 */
export function getAllSegmentLabels(): SegmentLabel[] {
  return [
    {
      id: 'vip_customers',
      name: 'VIP Customers',
      description: 'Loyal, frequent, high-spending customers - your best customers',
      recommendation: 'VIP treatment, exclusive offers, personalized service',
      color: '#00D084',
    },
    {
      id: 'high_value_at_risk',
      name: 'High Value At Risk',
      description: 'Big spenders but infrequent - high revenue risk if they churn',
      recommendation: 'Personal outreach, premium offers, check-in calls',
      color: '#FFA500',
    },
    {
      id: 'at_risk_spenders',
      name: 'At-Risk High Spenders',
      description: 'Used to buy frequently and spend well, but inactive recently',
      recommendation: 'Win-back campaign, special discount, re-engagement offer',
      color: '#FF6B6B',
    },
    {
      id: 'regular_customers',
      name: 'Regular Customers',
      description: 'Consistent, reliable customers with steady engagement',
      recommendation: 'Retention focus, cross-sell, build loyalty program',
      color: '#45B7D1',
    },
    {
      id: 'engaged_budget_conscious',
      name: 'Engaged Budget Conscious',
      description: 'Frequent shoppers but lower average order value - price-sensitive',
      recommendation: 'Volume incentives, bulk discounts, value bundling',
      color: '#96CEB4',
    },
    {
      id: 'at_risk_regular',
      name: 'At-Risk Regular Customers',
      description: 'Previously consistent customers, but becoming inactive recently',
      recommendation: 'Re-engagement campaign, remind about new products',
      color: '#FFB347',
    },
    {
      id: 'churned_customers',
      name: 'Churned Customers',
      description: 'Inactive for a long time with minimal historical engagement',
      recommendation: 'Win-back campaign or move to passive list',
      color: '#7F8C8D',
    },
    {
      id: 'new_low_value',
      name: 'New Low-Spenders',
      description: 'Recently active but with minimal purchase history - testing customers',
      recommendation: 'Nurture with educational content, incentivize first repeat purchase',
      color: '#BDC3C7',
    },
    {
      id: 'low_value_users',
      name: 'Low Value Users',
      description: 'Minimal engagement and spending - convert or deprioritize',
      recommendation: 'Low-cost engagement, automated nurture sequences',
      color: '#CCCCCC',
    },
  ];
}
