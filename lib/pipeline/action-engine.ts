/**
 * Action Engine
 * 
 * Generates business-actionable recommendations for each customer segment
 * Outputs:
 * - What to do (action)
 * - Why to do it (reasoning)
 * - How to do it (channel, template)
 * - Expected impact
 */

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
  urgency: number; // 1-10, how urgent is this action
  estimatedRoi: number; // percentage impact on retention/revenue
}

/**
 * Generate actions based on segment characteristics
 */
export function generateSegmentActions(
  segmentId: string,
  segmentName: string,
  rfmScore: number,
  recencyScore: number,
  frequencyScore: number,
  monetaryScore: number,
  segmentSize: number,
  totalRevenue: number
): SegmentAction {
  // VIP Customers - High Value, High Engagement
  if (segmentId === 'vip_customers') {
    const estimatedRevenue = (segmentSize / 10000) * totalRevenue * 0.4; // VIPs are ~40% of revenue
    return {
      segmentId,
      segmentName,
      action: 'Exclusive VIP loyalty program + early access to new products',
      channel: 'email',
      priority: 'high',
      expectedImpact: `+18% retention, +$${Math.round(estimatedRevenue * 0.15)} incremental revenue`,
      reasoning:
        'These customers generate 40% of revenue. Small improvements in retention have huge impact. Exclusive treatment keeps them engaged.',
      message: `You're in our VIP circle! Get exclusive early access to new products and 20% loyalty rewards on every purchase.`,
      offer: '20% loyalty bonus on next purchase',
      urgency: 8,
      estimatedRoi: 18,
    };
  }

  // High Value At Risk - Big spenders but infrequent
  if (segmentId === 'high_value_at_risk') {
    const estimatedRevenue = (segmentSize / 10000) * totalRevenue * 0.25;
    return {
      segmentId,
      segmentName,
      action: 'Personal outreach + premium offer to increase purchase frequency',
      channel: 'call',
      priority: 'critical',
      expectedImpact: `+22% frequency lift, +$${Math.round(estimatedRevenue * 0.22)} incremental revenue`,
      reasoning:
        'These customers have high LTV but low frequency - they are churn risks. Personal touch from account manager can significantly increase purchase frequency.',
      message: `Hi {{name}}, we noticed you're one of our most valued customers. We have some exclusive offers we'd love to discuss with you.`,
      offer: '15% discount + free expedited shipping on orders over $500',
      urgency: 9,
      estimatedRoi: 22,
    };
  }

  // At-Risk High Spenders - Used to spend well, haven't bought recently
  if (segmentId === 'at_risk_spenders') {
    const estimatedRevenue = (segmentSize / 10000) * totalRevenue * 0.2;
    return {
      segmentId,
      segmentName,
      action: 'Win-back campaign with special discount within 48 hours',
      channel: 'email',
      priority: 'critical',
      expectedImpact: `+12% re-engagement rate, +$${Math.round(estimatedRevenue * 0.12)} recovery revenue`,
      reasoning:
        `These customers haven't purchased in ${Math.round(30)} days but previously had high spend. They likely switched to competitors. Aggressive win-back is cost-effective.`,
      message: `We miss you, {{name}}! It's been a while. Here's 20% off your next order—just for you. Valid for 48 hours.`,
      offer: '20% discount code (expires 48 hours)',
      urgency: 10,
      estimatedRoi: 12,
    };
  }

  // Regular Customers - Steady, reliable
  if (segmentId === 'regular_customers') {
    const estimatedRevenue = (segmentSize / 10000) * totalRevenue * 0.2;
    return {
      segmentId,
      segmentName,
      action: 'Cross-sell campaign + loyalty program enrollment',
      channel: 'email',
      priority: 'high',
      expectedImpact: `+8% basket size, +$${Math.round(estimatedRevenue * 0.08)} incremental revenue`,
      reasoning:
        'These customers are reliable with room to grow. Cross-selling complementary products and loyalty program can increase AOV and lifetime value.',
      message: `Hi {{name}}, thank you for being a loyal customer! Join our rewards program and get 10% off + earn points on every purchase.`,
      offer: '10% first loyalty purchase bonus + earn 2x points',
      urgency: 6,
      estimatedRoi: 8,
    };
  }

  // Engaged Budget Conscious - Frequent but low spend
  if (segmentId === 'engaged_budget_conscious') {
    const estimatedRevenue = (segmentSize / 10000) * totalRevenue * 0.15;
    return {
      segmentId,
      segmentName,
      action: 'Volume incentives and bulk discount offers',
      channel: 'email',
      priority: 'medium',
      expectedImpact: `+14% basket size, +$${Math.round(estimatedRevenue * 0.14)} incremental revenue`,
      reasoning:
        'High frequency but low spend indicates price sensitivity. Volume discounts and bulk bundling can increase average order value without risking margins.',
      message: `Get more for less! Buy in bulk and save up to 30%. The more you buy, the bigger your discount.`,
      offer: 'Tiered bulk discounts: 15% off 2+ items, 25% off 5+, 30% off 10+',
      urgency: 5,
      estimatedRoi: 14,
    };
  }

  // At-Risk Regular Customers - Used to be consistent
  if (segmentId === 'at_risk_regular') {
    const estimatedRevenue = (segmentSize / 10000) * totalRevenue * 0.12;
    return {
      segmentId,
      segmentName,
      action: 'Re-engagement email sequence + reminder about new products',
      channel: 'email',
      priority: 'high',
      expectedImpact: `+7% reactivation rate, +$${Math.round(estimatedRevenue * 0.07)} recovery revenue`,
      reasoning:
        'Declining engagement often happens when customers forget about you or find alternatives. Low-cost re-engagement sequence can remind them of value.',
      message: `We've added so much new stuff since you last shopped! Check out our latest arrivals—personally picked for you.`,
      offer: '15% welcome-back discount on your next purchase',
      urgency: 7,
      estimatedRoi: 7,
    };
  }

  // Churned Customers - Inactive, minimal engagement
  if (segmentId === 'churned_customers') {
    const estimatedRevenue = (segmentSize / 10000) * totalRevenue * 0.05;
    return {
      segmentId,
      segmentName,
      action: 'Low-cost win-back nurture sequence or move to passive list',
      channel: 'email',
      priority: 'low',
      expectedImpact: `+2% reactivation rate, +$${Math.round(estimatedRevenue * 0.02)} recovery revenue`,
      reasoning:
        'These customers are likely lost to competitors. Low-cost nurture sequences may recover small percentage. Focus resources on higher-value segments.',
      message: `It's been a while! We've changed and we think you'll like it. Here's 25% off to give us another shot.`,
      offer: '25% comeback discount code',
      urgency: 2,
      estimatedRoi: 2,
    };
  }

  // New Low-Spenders - Recently active but low history
  if (segmentId === 'new_low_value') {
    const estimatedRevenue = (segmentSize / 10000) * totalRevenue * 0.08;
    return {
      segmentId,
      segmentName,
      action: 'Educational nurture sequence + incentive for repeat purchase',
      channel: 'email',
      priority: 'medium',
      expectedImpact: `+9% repeat purchase rate, +$${Math.round(estimatedRevenue * 0.09)} incremental revenue`,
      reasoning:
        'New customers with low spend are testing you. Education about product value and small repeat-purchase incentive can increase LTV.',
      message: `Thanks for your first purchase! Here's a 10% bonus to try something new. Also, here are insider tips to get more from {{product}}.`,
      offer: '10% repeat purchase discount + free shipping',
      urgency: 5,
      estimatedRoi: 9,
    };
  }

  // Low Value Users - Default
  return {
    segmentId,
    segmentName,
    action: 'Automated nurture sequence with minimal cost',
    channel: 'email',
    priority: 'low',
    expectedImpact: '+1-3% engagement, sustainable cost structure',
    reasoning:
      'These customers have minimal engagement and low spend. Focus on retention with low-cost automated sequences; deprioritize paid acquisition.',
      message: `Special offer just for you: 10% off when you shop again. We'd love to see you soon!`,
    offer: '10% discount on next purchase',
    urgency: 1,
    estimatedRoi: 1,
  };
}

/**
 * Generate action plan for all segments
 */
export function generateActionPlan(
  segments: Array<{
    segmentId: string;
    segmentName: string;
    rfmScore: number;
    recencyScore: number;
    frequencyScore: number;
    monetaryScore: number;
    size: number;
  }>,
  totalRevenue: number
): SegmentAction[] {
  return segments.map(segment =>
    generateSegmentActions(
      segment.segmentId,
      segment.segmentName,
      segment.rfmScore,
      segment.recencyScore,
      segment.frequencyScore,
      segment.monetaryScore,
      segment.size,
      totalRevenue
    )
  );
}
