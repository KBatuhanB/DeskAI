/**
 * Service Guide 2024 Content Module
 * 
 * Contains structured content from FedEx Service Guide 2024 (Pages 171-183)
 * Pre-processed and organized for optimal vector search indexing.
 * 
 * This content is used for:
 * 1. Initial database seeding
 * 2. Knowledge base updates
 * 3. Reference for semantic search
 * 
 * IMPORTANT: All content here uses ORIGINAL FedEx branding.
 * Brand masking is applied at query time, not at storage time.
 * This ensures we can update masking rules without re-indexing.
 * 
 * @module lib/ai/vector/service-guide-content
 */

// ============================================================================
// DOCUMENT METADATA
// ============================================================================

export const SERVICE_GUIDE_METADATA = {
  documentId: 'fedex-service-guide-2024',
  documentName: 'FedEx Service Guide 2024',
  version: '2024',
  revision: 'September 2024',
  pageRange: { start: 171, end: 183 },
  totalPages: 13,
  language: 'en-US',
  category: 'terms-and-conditions',
  lastUpdated: '2024-09-01',
};

// ============================================================================
// SECTION DEFINITIONS
// ============================================================================

export type SectionCategory = 
  | 'DUTIES_TAXES'
  | 'EXPORT_CONTROL'
  | 'PACKAGE_RULES'
  | 'SURCHARGES'
  | 'LIABILITY'
  | 'MONEY_BACK_GUARANTEE'
  | 'TRACKING'
  | 'PACKAGING'
  | 'PERISHABLES'
  | 'PICKUP_DELIVERY'
  | 'PROHIBITED_ITEMS'
  | 'RESTRICTIONS'
  | 'RETURNS'
  | 'ROUTING'
  | 'UNDELIVERABLE'
  | 'WARRANTIES'
  | 'INTERNATIONAL_CONNECT'
  | 'INTERNATIONAL_GROUND'
  | 'CONTACT_INFO'
  | 'INSPECTION'
  | 'GENERAL_POLICY';

export interface ContentSection {
  id: string;
  title: string;
  category: SectionCategory;
  pageNumber: number;
  content: string;
  subsections?: ContentSubsection[];
  keywords: string[];
  relatedIntents: string[];
}

export interface ContentSubsection {
  id: string;
  label: string;
  content: string;
}

// ============================================================================
// STRUCTURED CONTENT SECTIONS
// ============================================================================

export const SERVICE_GUIDE_SECTIONS: ContentSection[] = [
  // -------------------------------------------------------------------------
  // DUTIES AND TAXES
  // -------------------------------------------------------------------------
  {
    id: 'duties-taxes',
    title: 'Duties and Taxes',
    category: 'DUTIES_TAXES',
    pageNumber: 171,
    keywords: ['duties', 'taxes', 'customs', 'clearance', 'import', 'export', 'duty', 'tariff', 'VAT'],
    relatedIntents: ['PRICING_INQUIRY', 'POLICY_INQUIRY'],
    content: `Duties and taxes information for international shipments.`,
    subsections: [
      {
        id: 'duties-taxes-a',
        label: 'A',
        content: `In order to complete clearance of certain items through customs, FedEx may disburse duties and taxes as assessed by customs officials on behalf of the payer and assess a surcharge for doing so. For all shipments, FedEx may contact the payer and require confirmation of reimbursement arrangements as a condition to completion of clearance and delivery, and at our sole discretion, require payment of duties and taxes before release of the shipment to the recipient.`,
      },
      {
        id: 'duties-taxes-b',
        label: 'B',
        content: `FedEx only provides estimates of customs duties and taxes through the Estimate Duties and Taxes feature on FedEx Global Trade Manager at fedex.com. Final duties and taxes may vary.`,
      },
      {
        id: 'duties-taxes-c',
        label: 'C',
        content: `In the event the accuracy or propriety of duties and taxes assessed on a shipment is disputed, FedEx or its designated broker may review the shipping documents tendered with the shipment. If FedEx determines that the duties and taxes were properly assessed, the shipper agrees to pay the duties and taxes.`,
      },
      {
        id: 'duties-taxes-d',
        label: 'D',
        content: `In the event we disburse duties, taxes, or other fees to a customs agency, including the U.S. Merchandise Processing Fee, on behalf of the payer, the payer will be assessed a clearance service fee based on a flat rate or a percentage of the total amount disbursed. This clearance service fee will vary depending upon the destination country.`,
      },
      {
        id: 'duties-taxes-e',
        label: 'E',
        content: `If the sender fails to designate a payer on the air waybill, duties and taxes will automatically be billed to the recipient where allowed. Bill Sender Duties and Taxes and Bill Third Party Duties and Taxes are options available only for deliveries to specified locations (call FedEx International Customer Service at 1.800.463.3339 and say "international services").`,
      },
      {
        id: 'duties-taxes-f',
        label: 'F',
        content: `REGARDLESS OF ANY PAYMENT INSTRUCTIONS TO THE CONTRARY, THE SENDER IS ULTIMATELY RESPONSIBLE FOR PAYMENT OF DUTIES AND TAXES AND ALL FEES AND SURCHARGES RELATED TO OUR DISBURSEMENT OF DUTIES AND TAXES IF PAYMENT IS NOT RECEIVED. If a recipient or a third party from whom reimbursement confirmation is required refuses to pay the duties and taxes upon request, we may contact the sender. If the sender refuses to make satisfactory arrangements to reimburse FedEx, the shipment may be returned to the sender (in which case, sender will be responsible both for original and return charges), or placed into a general order warehouse or a customs-bonded warehouse, or considered undeliverable.`,
      },
      {
        id: 'duties-taxes-g',
        label: 'G',
        content: `If FedEx cannot obtain satisfactory confirmation of arrangements to reimburse it for amounts to be disbursed for duties and taxes, a shipment might be delayed. Such delays, or any other failure to comply with these conditions, constitute liabilities not assumed and are not service failures. Accordingly, they are not covered by the money-back guarantee.`,
      },
      {
        id: 'duties-taxes-h',
        label: 'H',
        content: `Payment for duties and taxes will be made by one of the following means at the sole discretion of FedEx: cash, check (personal or business, provided valid identification is offered), credit card, money order, traveler's check, or debit or deferment account. FedEx does not accept prepayment of duties and taxes at the time of shipment.`,
      },
      {
        id: 'duties-taxes-i',
        label: 'I',
        content: `We assume no responsibility for shipments abandoned in customs, and such shipments may be considered undeliverable.`,
      },
      {
        id: 'duties-taxes-j',
        label: 'J',
        content: `In the event that we require confirmation of duties and taxes reimbursement arrangements from the recipient, we will attempt to contact the recipient no later than 12 p.m. on the day the shipment is available for customs clearance in the destination country and inform the recipient of the estimated duties and taxes amount. If an arrangement satisfactory to us is made, the shipment will then be cleared through customs and delivered. If the shipment clears customs by 5 p.m. on the day arrangements are confirmed, delivery will be scheduled for the next business day by 5 p.m. or the end of the local business day. In the event we have cleared packages on your behalf and you do not have credit arrangements with FedEx, payment may be required prior to the release of your shipment.`,
      },
    ],
  },

  // -------------------------------------------------------------------------
  // EXPORT CONTROL LAWS
  // -------------------------------------------------------------------------
  {
    id: 'export-control-laws',
    title: 'Export Control Laws',
    category: 'EXPORT_CONTROL',
    pageNumber: 171,
    keywords: ['export', 'control', 'sanctions', 'compliance', 'regulations', 'ITAR', 'EAR', 'prohibited', 'license'],
    relatedIntents: ['POLICY_INQUIRY', 'SERVICE_INQUIRY'],
    content: `FedEx is headquartered in the U.S. and will not transport shipments that violate U.S. export controls nor export controls in the countries in which we operate. You are responsible for, and warrant, your compliance with all applicable laws, rules, and regulations, including, but not limited to, the U.S. Export Administration Regulations, the U.S. International Traffic in Arms Regulations, the U.S. Foreign Assets Control Regulations, and applicable export laws and regulations of any country to, from, through, or over which your shipment may be transported.

You agree, and warrant, that you will comply with all applicable U.S. government territorial sanctions prohibiting the export or re-export of goods, services, or technology to or from countries and regions listed by the U.S. government unilaterally or in coordination with other countries' sanctions. In addition, no commodities originating or manufactured in countries and regions subject to territorial sanctions are accepted for transportation anywhere in the world.

Any FedEx Returns service shipments that are forwarded to a third country must also comply with the export control requirements of the country of first departure. You agree to furnish such information and complete and attach to the air waybill such documents as necessary to comply with such laws, rules, and regulations.

In addition, unless licensed or authorized by the relevant government agency or otherwise permitted under applicable laws, you specifically warrant that you will not tender any shipments to us if you or any of the parties involved in the shipment are listed on any of the export controls or sanctions lists published and maintained by: the U.S. Department of Treasury, Office of Foreign Assets Control; the U.S. Department of Commerce, Bureau of Industry and Security; the U.S. Department of State, the United Nations Sanctions Committees; the European Union Council; and any other relevant authority.

Any shipments requiring a U.S. Department of State license or authorization, or requiring a U.S. Drug Enforcement Administration export permit, and certain in-bond shipments, must be shipped using our FedEx International Controlled Export service option, only available with FedEx International Priority Express, FedEx International Priority, FedEx International Priority Freight, or FedEx International Priority DirectDistribution services.

We assume no liability to you or any other person for any loss or expense—including, but not limited to, fines and penalties, or the rejection, blocking, or destruction of your shipment—if you fail to comply with any export controls, sanctions, or customs laws, rules, or regulations.`,
  },

  // -------------------------------------------------------------------------
  // EXTRA-LARGE PACKAGES
  // -------------------------------------------------------------------------
  {
    id: 'extra-large-packages',
    title: 'Extra-large Packages',
    category: 'PACKAGE_RULES',
    pageNumber: 171,
    keywords: ['extra-large', 'oversized', 'dimensional weight', 'size', 'girth', 'length', '151 lbs', '130 inches'],
    relatedIntents: ['PRICING_INQUIRY', 'SERVICE_INQUIRY', 'POLICY_INQUIRY'],
    content: `Extra-large packages are pieces weighing less than 151 lbs. (or destination country limit) that exceed 130 inches (or destination country limit) in length and girth combined. These pieces may be refused, or at our sole discretion may be considered as FedEx International Priority Freight, FedEx International Economy Freight, or FedEx International Deferred Freight shipments once accepted by us.

Dimensional-weight pricing is applicable on a per-shipment basis for extra-large packages. The chargeable weight is the greater of the actual weight or dimensional weight for extra-large packages and is applied on a per-shipment basis. The total shipment is subject to a minimum billable weight of 151 lbs. multiplied by the number of freight handling units.`,
  },

  // -------------------------------------------------------------------------
  // FUEL SURCHARGES
  // -------------------------------------------------------------------------
  {
    id: 'fuel-surcharges',
    title: 'Fuel and Other Surcharges',
    category: 'SURCHARGES',
    pageNumber: 173,
    keywords: ['fuel', 'surcharge', 'fees', 'additional charges', 'pricing'],
    relatedIntents: ['PRICING_INQUIRY'],
    content: `We reserve the right to assess fuel and other surcharges on shipments without notice. The duration and amount of any surcharge will be determined at our sole discretion. By tendering your shipment to FedEx, you agree to pay the surcharges, as determined by FedEx. The fuel surcharge rate, if applicable, is available on fedex.com.`,
  },

  // -------------------------------------------------------------------------
  // INSPECTION OF SHIPMENTS
  // -------------------------------------------------------------------------
  {
    id: 'inspection-shipments',
    title: 'Inspection of Shipments and Identification Requirement',
    category: 'INSPECTION',
    pageNumber: 173,
    keywords: ['inspection', 'open', 'examine', 'ID', 'identification', 'photo ID'],
    relatedIntents: ['POLICY_INQUIRY', 'SERVICE_INQUIRY'],
    content: `We may, at our sole discretion, open and inspect any shipment without notice. Governmental authorities may also open and inspect any shipment at any time. We may, at our sole discretion, require the shipper to provide their government-issued photo identification prior to tendering a package to FedEx.`,
  },

  // -------------------------------------------------------------------------
  // LIABILITIES NOT ASSUMED
  // -------------------------------------------------------------------------
  {
    id: 'liabilities-not-assumed',
    title: 'Liabilities Not Assumed',
    category: 'LIABILITY',
    pageNumber: 173,
    keywords: ['liability', 'damage', 'loss', 'claim', 'limit', 'not responsible', 'excluded', 'exception'],
    relatedIntents: ['POLICY_INQUIRY', 'COMPLAINT'],
    content: `FEDEX WILL NOT BE LIABLE FOR ANY DAMAGES IN EXCESS OF THE DECLARED VALUE OR US$100 OR THE AMOUNT SET BY THE MONTREAL OR WARSAW CONVENTIONS (AS AMENDED), WHICHEVER IS GREATER, FOR CARRIAGE OF A SHIPMENT ARISING FROM TRANSPORTATION SUBJECT TO THE TERMS AND CONDITIONS CONTAINED IN THE FEDEX SERVICE GUIDE, WHETHER OR NOT FEDEX KNEW OR SHOULD HAVE KNOWN THAT SUCH DAMAGES MIGHT BE INCURRED.

In no event shall FedEx, including, without limitation, agents, contractors, employees, and affiliates, be liable for any special, incidental, or consequential damages, including, without limitation, loss of profits or income, whether or not FedEx had knowledge that such damages might be incurred.`,
    subsections: [
      {
        id: 'liability-a',
        label: 'A',
        content: `The act, default, or omission of any person or entity, other than FedEx, including those of any local, state, or federal government agencies.`,
      },
      {
        id: 'liability-b',
        label: 'B',
        content: `The nature of the shipment, including any defect, characteristic, or inherent vice of the shipment.`,
      },
      {
        id: 'liability-c',
        label: 'C',
        content: `Your violation of any of the terms and conditions contained in the FedEx Terms and Conditions, as amended or supplemented, or on an air waybill, standard conditions of carriage, tariff, or other terms and conditions applicable to your shipment, including, but not limited to, the improper or insufficient packing, securing, marking, and addressing of shipments, or use of an account number not in good credit standing, or failure to give notices in the manner and time prescribed.`,
      },
      {
        id: 'liability-d',
        label: 'D',
        content: `Perils of the air, public enemies, criminal acts of any person(s) or entities including, but not limited to, acts of terrorism, public authorities acting with actual or apparent authority, authority of law, local disputes, civil commotion, hazards incident to a state of war, local, national, or international weather conditions (as determined solely by us), local, national, or international disruptions in air or ground transportation networks (as determined solely by us), strikes or anticipated strikes (of any entity, including, but not limited to, other carriers, vendors, or suppliers), labor disruptions or shortages caused by pandemic conditions or other public health event or circumstances, natural disasters (earthquakes, floods, and hurricanes are examples of natural disasters), conditions that present a danger to our personnel, and disruption or failure of communication and information systems (including, but not limited to, our systems).`,
      },
      {
        id: 'liability-k',
        label: 'K',
        content: `Erasure of data from or the loss or irretrievability of data stored on magnetic tapes, files, or other storage media, or erasure or damage of photographic images or soundtracks from exposed film.`,
      },
      {
        id: 'liability-l',
        label: 'L',
        content: `The loss of any personal or financial information including, but not limited to, social security numbers, dates of birth, driver's license numbers, credit card numbers, and financial account information.`,
      },
      {
        id: 'liability-m',
        label: 'M',
        content: `Our failure to honor package-orientation graphics (e.g., "up" arrows, "this end up" markings), "fragile" labels, or other special directions concerning packages.`,
      },
      {
        id: 'liability-n',
        label: 'N',
        content: `Your failure to ship goods in packaging approved by us prior to shipment where such prior approval is recommended or required.`,
      },
      {
        id: 'liability-o',
        label: 'O',
        content: `The shipment of fluorescent tubes, neon lighting, neon signs, X-ray tubes, laser tubes, light bulbs, quartz crystal, quartz lamps, glass tubes such as those used for specimens, and glass containers such as those used in laboratory test environments.`,
      },
      {
        id: 'liability-bb',
        label: 'BB',
        content: `Damage to computers, or any components thereof, or any electronic equipment when shipped in any packaging other than: 1. The manufacturer's original packaging, which is undamaged and has retained a good, rigid condition. 2. Packaging that is in accordance with the FedEx packaging guidelines available online at fedex.com/en-us/shipping/packing.html. 3. FedEx laptop packaging, for shipments of laptop computers. 4. FedEx small electronic device packaging, for shipments of cell phones, handheld computers, MP3 players, and similar items. 5. FedEx tablet packaging, for shipments of tablet computers.`,
      },
      {
        id: 'liability-ii',
        label: 'II',
        content: `Dangerous goods shipments that the shipper did not properly declare, including proper documentation, markings, labels, and packaging. FedEx will not pay a claim on undeclared or hidden dangerous goods and the FedEx Money-Back Guarantee does not apply.`,
      },
    ],
  },

  // -------------------------------------------------------------------------
  // MONEY-BACK GUARANTEE POLICY
  // -------------------------------------------------------------------------
  {
    id: 'money-back-guarantee',
    title: 'Money-Back Guarantee Policy',
    category: 'MONEY_BACK_GUARANTEE',
    pageNumber: 173,
    keywords: ['money-back', 'guarantee', 'refund', 'credit', 'late delivery', 'service failure', 'reimbursement'],
    relatedIntents: ['POLICY_INQUIRY', 'COMPLAINT', 'PRICING_INQUIRY'],
    content: `We offer a money-back guarantee for our services. This guarantee can be suspended, modified, or revoked at our sole discretion without prior notice to you.

Money-Back Guarantee: For U.S.-based payers, we will, at our option, and upon request, either refund or credit to the applicable invoice only your transportation charges if we deliver a shipment 60 seconds or more after the applicable delivery commitment.

The money-back guarantee applies to shipments tendered using the following services: FedEx International First, FedEx International Next Flight, FedEx International Priority Express, FedEx International Priority, FedEx International Priority Freight, FedEx International Economy, FedEx International Economy Freight, FedEx International Priority DirectDistribution, FedEx International Priority DirectDistribution Freight, FedEx International Premium, FedEx International Ground, and FedEx International Ground Consolidation shipments to Canada.

This money-back guarantee is your exclusive remedy in the event of a service failure for the recovery of all or any portion of the FedEx charges for a shipment. If the money-back guarantee is suspended, there is no remedy or recovery of charges for a service failure. There are no delivery commitments for shipments on which the money-back guarantee is suspended.`,
    subsections: [
      {
        id: 'mbg-limitations',
        label: 'Limitations',
        content: `1. Credits for transportation charges will be applied to the payer's account only, and refunds will be made payable to the payer only.
2. At the sole discretion of FedEx, the money-back guarantee may not be honored when the request is made by, or the information utilized to determine the status of the package is determined by, a third party other than the payer of the charges.
3. Only one refund or credit is permitted per package. In the case of multiple-piece shipments, this money-back guarantee applies to each package in the shipment.
4. A credit or refund under our money-back guarantee policy will be applied only against charges for the shipment giving rise to the credit.
5. An exact delivery commitment time can be obtained only by telephoning International Customer Service and supplying us with all of the following: Commodity being shipped, Date of the shipment, Exact destination, Weight of the shipment, Value of the shipment.`,
      },
      {
        id: 'mbg-exceptions',
        label: 'Exceptions',
        content: `FedEx will not be obligated to refund or credit your transportation charges if:
1. We provide you with proof of timely delivery.
2. The service failure resulted from circumstances described under the Liabilities Not Assumed section.
3. The payer's FedEx account number was not in good credit standing.
4. The shipment was scheduled for delivery on the Wednesday immediately prior to Thanksgiving and was delivered within 90 minutes of the published delivery commitment time.
5. The shipment was scheduled for delivery during the seven calendar days before Christmas Day and was delivered by the end of the day on the published delivery commitment date.
6. The shipment was undeliverable or returned.
7. The shipment contained dangerous goods or dry ice.
8. The shipment was delayed due to an incorrect address or to the unavailability or refusal of an appropriate or eligible person to accept delivery.
9. The shipment was delayed due to customs or regulatory delays.
10. The delay in delivery was caused by adherence to FedEx policies regarding the payment of duties and taxes.`,
      },
      {
        id: 'mbg-request',
        label: 'Refund or Credit Requests',
        content: `To qualify for a refund or credit due to a service failure, you must notify us of the service failure and request a refund or credit of your transportation charges in compliance with the conditions listed below.

You may request a refund or credit of transportation charges due to a service failure in the following ways:
a. Use our internet application FedEx Billing Online at fedex.com if you are a registered user; or
b. Submit your request through the invoice adjustment feature at fedex.com; or
c. Submit the request via our telephone invoice adjustment system at 1.800.463.3339 (say "billing").

Your notification of a service failure must include your FedEx account number, if any; the FedEx tracking number; and the date of the shipment.

All requests for refund or credit of transportation charges must be received via one of the approved channels within 15 calendar days of the invoice date or within 15 calendar days from the ship date if you are paying by credit card or in advance by cash, check, or money order.`,
      },
    ],
  },

  // -------------------------------------------------------------------------
  // PACKAGE TRACKING
  // -------------------------------------------------------------------------
  {
    id: 'package-tracking',
    title: 'Package Tracking/Tracing',
    category: 'TRACKING',
    pageNumber: 174,
    keywords: ['tracking', 'trace', 'track', 'status', 'location', 'air waybill', 'shipment status'],
    relatedIntents: ['TRACKING_LOOKUP', 'SERVICE_INQUIRY'],
    content: `Tracing of international packages is available upon request. Call FedEx International Customer Service at 1.800.463.3339 (say "international services") and a tracing specialist will assist you.

To trace your package, you must have all of the following information when you call us:
A. Air waybill number.
B. Date of shipment.
C. Recipient's name and address.
D. Number of packages and total weight of shipment.
E. Contents and value of shipment.
F. Your name and phone number, so we can call you back.`,
  },

  // -------------------------------------------------------------------------
  // PACKAGING AND MARKING
  // -------------------------------------------------------------------------
  {
    id: 'packaging-marking',
    title: 'Packaging and Marking',
    category: 'PACKAGING',
    pageNumber: 176,
    keywords: ['packaging', 'packing', 'box', 'wrap', 'cushioning', 'tape', 'label', 'marking', 'seal'],
    relatedIntents: ['POLICY_INQUIRY', 'SERVICE_INQUIRY'],
    content: `You must comply with all applicable laws (including, but not limited to, local, state, federal, and international laws), including those governing packing, marking, and labeling for all shipments.

It is the responsibility of the sender to properly complete the air waybill. The sender's address on an air waybill or electronic shipping device must show the country in which the shipment is tendered to FedEx.

All packages must be prepared and packed by the shipper for safe transportation with ordinary care in handling in an express-transportation environment. Any articles susceptible to damage as a result of conditions that may be encountered in transportation, such as changes in temperature or atmospheric pressure, must be adequately protected by proper packaging. FedEx assumes no liability for perishables or commodities that could be damaged by exposure to heat or cold.

Each shipment must be legibly and durably marked with the name, address, and ZIP code/postal code of both the shipper and recipient. Packages cannot be wrapped in kraft paper.`,
    subsections: [
      {
        id: 'packaging-condition',
        label: 'Packaging Condition',
        content: `You must use packaging in new or like-new condition. All packaging must be large enough to allow cushioning on top, bottom, and sides. Contents must be properly packaged to eliminate shifting.

To be in like-new condition:
• Packaging must not have any holes, tears, dents, or creases.
• Boxes must have no crushed corners.
• All previous shipping labels and barcodes must be covered or concealed.

All flaps, seams, and edges must be securely sealed with a minimum 2-inch-wide packing tape.`,
      },
      {
        id: 'packaging-special-items',
        label: 'Special Items',
        content: `Items that cannot be packed into cartons (such as auto tail pipes, mufflers, tires, and rims) must have all sharp edges and protrusions wrapped, and the address label must be secured using the tie-on tag or the tire/crate label provided by FedEx.

Briefcases, luggage, garment bags, aluminum cases, plastic cases, computer cartons, or similar types of items whose outer finish might be damaged by adhesive labels, soiling, marking, or other types of surface damage that is normal with ordinary care in handling should be placed in a protective container for shipment. Casters, wheels, and rollers must be removed or packaged.`,
      },
      {
        id: 'packaging-coolers',
        label: 'Coolers and Temperature Control',
        content: `Expanded polystyrene foam coolers must be shipped inside a sturdy outer container unless tested and approved for acceptance by FedEx Packaging Design and Development. Information on how to submit your packaging for testing is available at fedex.com/en-us/shipping/packing.html.

FedEx does not recommend the use of wet ice (frozen water) as a refrigerant. Packages containing wet ice must be prepared to prevent the leakage of any liquid, regardless of package orientation.`,
      },
      {
        id: 'packaging-freight',
        label: 'International Freight',
        content: `For international freight shipments, freight must be on a skid, pallet, or other forkliftable base. Boxes should be stacked squarely on the skid without hanging over the edge, and the weight should be distributed evenly on the skid to avoid excess weight being placed on materials inside the cartons. Use 70-gauge stretchwrap and pass a minimum of two bands (tightly secured) through the skid voids and around all cartons.`,
      },
    ],
  },

  // -------------------------------------------------------------------------
  // PERISHABLES
  // -------------------------------------------------------------------------
  {
    id: 'perishables',
    title: 'Perishables',
    category: 'PERISHABLES',
    pageNumber: 176,
    keywords: ['perishable', 'food', 'temperature', 'refrigerated', 'spoil', 'cold', 'heat'],
    relatedIntents: ['POLICY_INQUIRY', 'SERVICE_INQUIRY'],
    content: `Shipments containing perishable articles must be packaged for a minimum transit time of at least 24 hours greater than our delivery commitment time for the shipment.

Shipping perishable articles over a weekend or holiday is discouraged, and packaging such shipments for longer transit times is required. We recommend that you ship perishable items via FedEx International First, FedEx International Priority Express, FedEx International Priority, or FedEx International Priority Freight and have your proposed packaging evaluated by FedEx Packaging Design and Development. Information on how to submit your packaging for evaluation is available at fedex.com/en-us/shipping/packing.html.

Some perishables are prohibited from shipment (see the Prohibited Items section). FedEx International Ground and FedEx International Ground Consolidation shipments to Canada may not contain perishables (including, but limited to, perishable foodstuffs and foods and beverages; perishable pharmaceuticals; and any other items requiring refrigeration or other environmental control).

For non-prohibited perishable shipments, your failure to use proper packaging releases us from any liability for spoiled perishables that we would otherwise assume.`,
  },

  // -------------------------------------------------------------------------
  // PICKUP AND DELIVERY
  // -------------------------------------------------------------------------
  {
    id: 'pickup-delivery',
    title: 'Pickup and Delivery',
    category: 'PICKUP_DELIVERY',
    pageNumber: 176,
    keywords: ['pickup', 'delivery', 'schedule', 'residential', 'commercial', 'signature', 'attempt'],
    relatedIntents: ['SERVICE_INQUIRY', 'TRACKING_LOOKUP', 'POLICY_INQUIRY'],
    content: `We provide delivery service at no additional charge to international destinations within primary service areas.

Agents are utilized for deliveries to points in extended service areas (ESAs). Depending on the final destination, an ESA surcharge per shipment may be applied for U.S. export shipments.

We do not offer a restricted-delivery service and may deliver to someone other than the person or entity named as the recipient. We also may make an indirect delivery. Indirect delivery is a completed delivery to an address or location other than the address on the air waybill. Package addresses must include the complete street address and telephone or telex number of the recipient.

Shipments to hotels, hospitals, government offices or installations, university campuses, or other facilities that utilize a mailroom or other central receiving area will be delivered to the central receiving area, unless otherwise authorized and approved by FedEx.`,
    subsections: [
      {
        id: 'pickup-scheduling',
        label: 'Scheduling Pickups',
        content: `Any person scheduling a pickup other than the sender must provide a FedEx account number in good credit standing, otherwise the pickup must be scheduled by the sender. We require a minimum of two hours from the time the shipment(s) will be ready to make the pickup. (Contact FedEx International Customer Service for the specific lead times required.) Repeated pickup attempts without packages being ready may result in the cancellation of pickup privileges.`,
      },
      {
        id: 'pickup-residential',
        label: 'Residential Delivery',
        content: `We reserve the right to assess a Residential Delivery surcharge on any shipment delivered to a home or private residence, including locations where a business is operated from a home, or on any shipment in which the shipper has designated the delivery address as a residence, including shipments where the delivery location has been designated as Residential Delivery in error.`,
      },
      {
        id: 'pickup-freight',
        label: 'Freight Pickup/Delivery',
        content: `FedEx International Priority Freight, FedEx International Economy Freight, or FedEx International Deferred Freight shipments picked up or delivered to H3 areas will be picked up or delivered via cartage agents and a special handling fee will apply. Freight pickup and delivery is not available on weekends (except in offshore locations where standard business days vary) for FedEx International Priority Freight, FedEx International Economy Freight, and FedEx International Deferred Freight.`,
      },
    ],
  },

  // -------------------------------------------------------------------------
  // PROHIBITED ITEMS
  // -------------------------------------------------------------------------
  {
    id: 'prohibited-items',
    title: 'Prohibited Items',
    category: 'PROHIBITED_ITEMS',
    pageNumber: 177,
    keywords: ['prohibited', 'banned', 'not allowed', 'cannot ship', 'restricted', 'illegal', 'dangerous'],
    relatedIntents: ['POLICY_INQUIRY', 'SERVICE_INQUIRY'],
    content: `You are prohibited from tendering the following items for shipment to any international destinations unless otherwise indicated, and you agree not to do so. This list is not all-inclusive and is subject to modification without notice. FedEx reserves the right to open and inspect any package tendered for delivery. FedEx will refuse and may return any shipment that is considered unsafe, unlawful, or violates these terms and conditions.`,
    subsections: [
      {
        id: 'prohibited-1-10',
        label: 'Items 1-10',
        content: `1. APO/FPO/DPO addresses.
2. C.O.D. shipments.
3. Alcoholic beverages, except as provided in the Alcoholic Beverages section.
4. Ammunition of any kind.
5. Human corpses, human organs or body parts, human and animal embryos, or cremated or disinterred human remains.
6. Explosives. (Class 1.4 explosives are acceptable for carriage to Canada, Germany, France, Japan, United Arab Emirates, and United Kingdom.)
7. Items resembling a bomb, hand grenade, or other explosive device, except as provided in the Dangerous Goods section. This includes, but is not limited to, inert products such as novelty items, training aids, and works of art.
8. Firearms, weaponry, and their parts (acceptable between the U.S. and Puerto Rico).
9. Bump fire stocks and other rapid-fire trigger activators.
10. Ghost guns and other firearms, frames, or receivers not containing a serial number, including, but not limited to, items that are designed to or may readily be completed, assembled, restored, or otherwise converted to function as a frame or receiver.`,
      },
      {
        id: 'prohibited-11-20',
        label: 'Items 11-20',
        content: `11. Any firearm or other weapon manufactured using a 3-D printing machine.
12. 3-D printing machines designed, or that function exclusively, to manufacture firearms.
13. Perishables including foodstuffs and foods and beverages; perishable pharmaceuticals; and any other items requiring refrigeration or other environmental control. An exception is available by contract only.
14. Live animals including insects, except as provided in the Live Animals section.
15. Animal carcasses, insects, and pets. Taxidermy-finished hunting trophies or completely processed (dried) specimens of whole animals or parts of animals are acceptable for shipment into the U.S.
16. Plants and plant material, including cut flowers (cut flowers are acceptable from the U.S. to selected points in Canada and from Colombia, Ecuador, and the Netherlands to the U.S. except that they may not be shipped using FedEx International Ground service).
17. Lottery tickets and gambling devices where prohibited by law.
18. Money/currency/cash (including cash equivalents such as negotiable instruments, endorsed stocks, bonds, and cash letters).
19. Pornographic and/or obscene material.
20. Shipments being processed under various regulatory requirements including Duty drawback claims, Temporary Import Bonds, U.S. State Department licenses, Carnets, U.S. Drug Enforcement Administration export permit, Letters of Credit, Certificate of Registration shipments, United States Foreign Trade Zones or bonded warehouses, or export licenses.`,
      },
      {
        id: 'prohibited-21-30',
        label: 'Items 21-30',
        content: `21. Waste as defined by any law or regulation. This includes, but is not limited to, medical waste (such as hypodermic needles or syringes, contaminated medical equipment, or articles being sent for sterilization, recycling, or disposal), batteries that are capable of posing a safety hazard (such as used or damaged batteries), or items that pose an environmental hazard (such as used fluorescent bulbs).
22. Shipments that may cause damage to, or delay of, equipment, personnel, or other shipments.
23. Shipments that require us to obtain any special license or permit for transportation, importation, or exportation.
24. Shipments or commodities whose carriage, importation, or exportation is prohibited by any law, statute, or regulation.
25. Counterfeit goods, including, but not limited to, goods under a trademark that is identical to or substantially indistinguishable from a registered trademark, without the approval or oversight of the registered trademark owner (also commonly referred to as "fake goods" or "knock-offs").
26. Tobacco and tobacco products, including but not limited to cigarettes, cigars, loose tobacco, smokeless tobacco, hookah, or shisha.
27. Electronic cigarettes and their component parts, any other similar device that vaporizes or aerosolizes any substance for inhalation, and any noncombustible substance, regardless of the presence of nicotine, that can be used with any such device.
28. Marijuana, as defined by U.S. federal law, including marijuana intended for recreational or medicinal use and marijuana-derived cannabidiol ("CBD"); any product with any amount of tetrahydrocannabinols ("THC"); and synthetic cannabinoids.
29. Raw or unrefined hemp plants, or their subparts (including, but not limited to, hemp stalks, hemp leaves, hemp flowers, and hemp seeds).
30. Any substance that has not been approved for a medical use by the U.S. Food and Drug Administration and also has been listed as a Drug or Chemical of Concern by the U.S. Drug Enforcement Administration, including, but not limited to, kratom and Salvia divinorum.`,
      },
      {
        id: 'prohibited-31-36',
        label: 'Items 31-36',
        content: `31. Shipments with a declared value for customs in excess of that permitted for a specific destination.
32. Dangerous goods and hazardous materials except as permitted under the Dangerous goods and hazardous materials section of these terms and conditions.
33. Packages that are wet, leaking, or emit an odor of any kind.
34. Wildlife products that require U.S. Fish and Wildlife Service export clearance by FedEx prior to exportation from the U.S.
35. In-bond shipments destined to or being withdrawn from a Foreign Trade Zone or bonded warehouse, unless the FedEx International Broker Select option is selected for U.S. import shipments, or the FedEx International Controlled Export service option is selected for U.S. export shipments.
36. FedEx International Ground and FedEx International Ground Consolidation shipments containing the following goods are prohibited: Furs, Liquid mercury, Infectious or non-infectious human or animal cells/tissue/bodily fluids, Fully regulated hazardous materials, Inhalation hazards, Prescription drugs, Soil or dirt, Personal Effects and Household Effects, Improperly packaged shipments, Live insects.`,
      },
    ],
  },

  // -------------------------------------------------------------------------
  // RESTRICTIONS
  // -------------------------------------------------------------------------
  {
    id: 'restrictions',
    title: 'Restrictions',
    category: 'RESTRICTIONS',
    pageNumber: 179,
    keywords: ['restrictions', 'limits', 'weight', 'size', 'maximum', 'country', 'service'],
    relatedIntents: ['POLICY_INQUIRY', 'SERVICE_INQUIRY', 'ZONE_INQUIRY'],
    content: `A. Size restrictions vary by country.

B. Per-package weight limits may vary by country.

C. There is no limit on the aggregate weight of a multiple-piece shipment (except to Argentina), provided each individual package does not exceed the per-package weight limit for the destination country. Shipments exceeding 500 lbs. require advance arrangements with us. You must call us to arrange for pickup commitments and delivery commitments. The money-back guarantee will apply only once a delivery commitment has been established by FedEx after pickup of your shipment.

D. No more than one type of service may be indicated on a single air waybill and no more than one FedEx Envelope, FedEx 10kg Box, or FedEx 25kg Box may be shipped on a single air waybill.

E. You may ship up to 10 different commodities on a single air waybill.

F. The declared value for carriage cannot exceed the declared value for customs as indicated on the air waybill.`,
  },

  // -------------------------------------------------------------------------
  // RETURN AND IMPORT SHIPPING
  // -------------------------------------------------------------------------
  {
    id: 'return-import-shipping',
    title: 'Return and Import Shipping Options',
    category: 'RETURNS',
    pageNumber: 179,
    keywords: ['return', 'import', 'global returns', 'create import', 'reverse logistics'],
    relatedIntents: ['POLICY_INQUIRY', 'SERVICE_INQUIRY'],
    content: `Shipments returned to the United States using the FedEx Global Returns service option are governed by the terms and conditions applicable to the country from which the shipment is returned. Those terms and conditions of service may vary from country to country. Consult fedex.com/en-us/shipping/returns/global.html or our local office in the origin country for details.

Returns customers may use a currency other than U.S. dollars. Note that currency conversion rates may fluctuate. If a currency other than U.S. dollars is used, the U.S. returns party must check the current conversion rate to determine if an Electronic Export Information (EEI) is required to be filed.

FOR FEDEX GLOBAL RETURNS, NOTWITHSTANDING ANY PAYMENT INSTRUCTIONS THAT ARE GIVEN TO FEDEX, THE PARTY THAT INITIATES A RETURN SHIPMENT TRANSACTION WITH FEDEX IS ULTIMATELY LIABLE FOR, WILL BE BILLED FOR, AND AGREES TO PAY, ALL CHARGES AND FEES, INCLUDING ANY SPECIAL HANDLING FEES AND ANY DUTIES OR TAXES WHICH WE HAVE DISBURSED, REGARDLESS OF ANY PAYMENT INSTRUCTIONS TO THE CONTRARY, IF THE SENDER OR THIRD PARTY FAILS OR REFUSES TO PAY.

Shipments initiated via the Create Import Shipment feature on fedex.com are governed by the terms and conditions applicable to the country from which the shipment originates. Those terms and conditions of service may vary from country to country.`,
  },

  // -------------------------------------------------------------------------
  // UNDELIVERABLE SHIPMENTS
  // -------------------------------------------------------------------------
  {
    id: 'undeliverable-shipments',
    title: 'Undeliverable Shipments',
    category: 'UNDELIVERABLE',
    pageNumber: 179,
    keywords: ['undeliverable', 'refused', 'cannot deliver', 'wrong address', 'return to sender', 'abandoned'],
    relatedIntents: ['TRACKING_LOOKUP', 'COMPLAINT', 'POLICY_INQUIRY'],
    content: `An undeliverable shipment is one that cannot be delivered for reasons that include, but are not limited to, any of the following:
• The recipient refuses to pay for a bill-recipient shipment.
• The recipient refuses to accept the shipment prior to, during, or after delivery.
• The recipient's delivery address cannot be located.
• The shipment was addressed to an area not served by FedEx.
• The shipment's contents or packaging are damaged to the point that rewrapping is not possible.
• The shipment is unable to clear customs.
• The shipment would likely cause damage or delay to other shipments or property or injury to personnel.
• The shipment contains prohibited items.
• The recipient's place of business is closed.
• No appropriate person was available to accept the shipment at a delivery location on the initial delivery attempt or reattempts.
• The shipment was improperly packaged.
• The recipient of a Hold at Location shipment cannot be contacted or the recipient fails to retrieve the shipment.
• The shipper, recipient, or any other party involved in the shipment is listed on any of the export controls or sanctions lists.
• FedEx is unable to identify the shipper and/or recipient information.`,
    subsections: [
      {
        id: 'undeliverable-return',
        label: 'Return Process',
        content: `If a shipment is undeliverable for any reason, we may attempt to notify the sender to arrange for the return of the shipment if local customs regulations will allow. If the sender cannot be contacted within five business days, we may place the shipment in a general order warehouse or a customs-bonded warehouse or will dispose of the shipment.

FedEx reserves the right, at its sole discretion, and without notice, to sell, destroy, or otherwise dispose of undeliverable shipments. By tendering a shipment, the shipper agrees to transfer and convey good and sufficient title of the contents of undeliverable shipments to FedEx, and agrees to pay any costs incurred in returning, storing, or in the sale, destruction, or disposal thereof.`,
      },
      {
        id: 'undeliverable-charges',
        label: 'Return Charges',
        content: `For shipments returned from international points to the U.S., return charges and fees will be assessed to the original shipper, along with the original charges and fees. Also included will be any other charges incurred by us, including, but not limited to, duties, taxes, clearance service fees, and storage fees, if applicable. For returned shipments containing dangerous goods, the shipper must supply a completed return air waybill and all other required documents.`,
      },
    ],
  },

  // -------------------------------------------------------------------------
  // WARRANTIES
  // -------------------------------------------------------------------------
  {
    id: 'warranties',
    title: 'Warranties',
    category: 'WARRANTIES',
    pageNumber: 180,
    keywords: ['warranty', 'guarantee', 'no warranty', 'as is', 'disclaimer'],
    relatedIntents: ['POLICY_INQUIRY'],
    content: `WE MAKE NO WARRANTIES, EXPRESS OR IMPLIED. If you have questions or concerns regarding FedEx services, please send your correspondence to FedEx Customer Relations Department, 3875 Airways Blvd., Module H, Memphis, TN 38116.`,
  },

  // -------------------------------------------------------------------------
  // FEDEX INTERNATIONAL CONNECT PLUS
  // -------------------------------------------------------------------------
  {
    id: 'international-connect-plus',
    title: 'FedEx International Connect Plus Supplemental Terms',
    category: 'INTERNATIONAL_CONNECT',
    pageNumber: 180,
    keywords: ['international connect plus', 'FICP', 'auto-redirect', 'locker', 'retail pickup'],
    relatedIntents: ['SERVICE_INQUIRY', 'POLICY_INQUIRY'],
    content: `In addition to the FedEx Terms and Conditions applicable to FedEx international services and service options, the following terms apply to the FedEx International Connect Plus ("FICP") service. In the event of a conflict between the FedEx Terms and Conditions and these FICP terms, the FICP terms take precedence.

A. The Money-Back Guarantee Policy does not apply to shipments tendered under the FICP service, and notwithstanding any provision to the contrary, Shipper is not entitled to request Money-Back Guarantee for FICP shipments.

B. Where available, FedEx reserves the right to auto-redirect to hold (ARTH) any shipment to a location determined by FedEx (e.g., a retail pickup point location or locker alliance). In some destinations, ARTH will be made prior to any delivery attempt. When ARTH is utilized, the recipient will be made aware of the pickup location and other pickup information through a door tag or automated notice sent to his/her mobile device or email address. Where not prohibited by applicable law, Shipper shall provide FedEx with contact information (email address and mobile number) for the recipient so that FedEx may provide the recipient the option to use FedEx Delivery Manager to manage the delivery of the shipment.

C. FICP is only available to select countries and territories. See fedex.com/en-us/shipping/international/ecommerce-connect-plus.html for more information.`,
  },

  // -------------------------------------------------------------------------
  // FEDEX INTERNATIONAL GROUND TERMS
  // -------------------------------------------------------------------------
  {
    id: 'international-ground-terms',
    title: 'Additional Terms for FedEx International Ground',
    category: 'INTERNATIONAL_GROUND',
    pageNumber: 180,
    keywords: ['international ground', 'canada', 'ground consolidation', 'customs clearance', 'brokerage'],
    relatedIntents: ['SERVICE_INQUIRY', 'POLICY_INQUIRY', 'PRICING_INQUIRY'],
    content: `In addition to the preceding terms and conditions, the additional terms and conditions below apply exclusively to FedEx International Ground and FedEx International Ground Consolidation shipments to Canada.`,
    subsections: [
      {
        id: 'ig-billing',
        label: 'Billing',
        content: `Duties, taxes, clearance entry (brokerage) fees, and clearance service fees may be assessed on the contents of shipments destined for Canada. These are payable by the importer of record (normally the consignee, unless otherwise indicated) in the first instance.

For FedEx International Ground brokerage-inclusive shipments, duties and taxes may be billed to the shipper, recipient, or third party. If a clearance entry fee applies, the payer of duties and taxes will be billed for the clearance entry fee.

Charges to the shipper's account in currencies other than U.S. dollars will be converted to U.S. dollars, using a weekly Wall Street Journal conversion rate corresponding to the pickup date of the shipment.

Regardless of any payment instructions to the contrary, the shipper is ultimately liable for all charges and fees relating to a shipment, including, but not limited to, any duties or taxes that FedEx has disbursed.`,
      },
      {
        id: 'ig-consolidation',
        label: 'Consolidation Service',
        content: `Shippers utilizing FedEx International Ground Consolidation must meet all requirements as stated in the program-requirements document. By utilizing this consolidation service, the shipper agrees that:
1. FedEx will determine in its sole discretion which shipments will be consolidated or excluded from a consolidation.
2. FedEx is not liable for any increased brokerage costs associated with shipments that are not ultimately consolidated and clear customs as separate shipments. Any non-consolidated shipment may require a separate customs brokerage charge.
3. FedEx reserves the right to update program requirements and participant eligibility at any time.
4. All associated fees, limitations, and liabilities not assumed in these FedEx terms and conditions apply to any packages shipped under this program.`,
      },
      {
        id: 'ig-customs',
        label: 'Customs Clearance',
        content: `Brokerage-inclusive service is the automatic default for FedEx International Ground service on FedEx electronic shipping solutions. In some instances, at the option of FedEx, FedEx may accept instructions from the importer of record to use a designated customs broker other than the broker arranged by FedEx or the broker designated by the shipper.

When FedEx arranges clearance services, a clearance entry fee will be added as a clearance service fee to the duty-and-tax invoice to cover processes required to check the Commercial Invoice submitted with the shipment and to complete entry preparation procedures required by either U.S. Customs and Border Protection or the Canada Border Services Agency.`,
      },
      {
        id: 'ig-northern-canada',
        label: 'Northern Canada Surcharge',
        content: `Canada packages destined to the Yukon, Northwest Territories, Nunavut, and Labrador are restricted to a maximum 70-lb. weight limit and will incur an additional charge. Packages weighing more than 70 lbs. may be refused or returned to the shipper. However, at our sole discretion, they may be accepted and delivered for an additional charge.

These additional charges apply to postal codes A0K, A0P–A0R, A2V, and X0A–Y9Z. The charges are in addition to applicable transportation charges.`,
      },
    ],
  },

  // -------------------------------------------------------------------------
  // CONTACT INFORMATION
  // -------------------------------------------------------------------------
  {
    id: 'contact-information',
    title: 'Contact Information',
    category: 'CONTACT_INFO',
    pageNumber: 183,
    keywords: ['contact', 'phone', 'customer service', 'call', 'support', 'help'],
    relatedIntents: ['GENERAL_SUPPORT', 'SERVICE_INQUIRY'],
    content: `Your shipping resources:

Online at fedex.com:
• Shipping the way you want it
• Packing services and shipping supplies
• Schedule and manage pickups
• Track package status
• Use international shipping tools
• Manage your FedEx account
• Shipping solutions for your needs

Customer Service: 1.800.463.3339
SAY/PRESS options:
• "Schedule a pickup" - 1
• "Track a package" - 2
• "Find FedEx locations" - 3
• "Order shipping supplies" - 4
• "Get rates" - 5
• "Claims" - 61
• "Billing and payments" - 62
• "Technical support" - 63
• "FedEx Office services" - 64
• "New account setup" - 65
• "Freight" - 66
• "Dangerous goods" - 81
• "Hazardous materials" - 81
• "Representative" - 0

FedEx International Customer Service: 1.800.463.3339 (say "international services")
FedEx SameDay Services: 1.800.399.5999
FedEx Express Freight Customer Service: 1.800.332.0807
FedEx Freight: 1.866.393.4585
FedEx Custom Critical: 1.800.762.3787
FedEx Logistics: 1.800.249.2953
FedEx Charters: 1.800.238.0181
FedEx Regulatory Consulting: 1.800.851.3336
FedEx Packaging Services: 1.800.633.7019
Telecommunications Device for the Deaf: 1.800.238.4461 (7 a.m. to 8 p.m. CT, weekdays)

In person: FedEx locations at fedex.com/locate
FedEx Office: 1.800.463.3339 (say "FedEx Office services")`,
  },
];

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Get all sections by category
 */
export function getSectionsByCategory(category: SectionCategory): ContentSection[] {
  return SERVICE_GUIDE_SECTIONS.filter(section => section.category === category);
}

/**
 * Get section by ID
 */
export function getSectionById(id: string): ContentSection | undefined {
  return SERVICE_GUIDE_SECTIONS.find(section => section.id === id);
}

/**
 * Get all sections related to a specific intent
 */
export function getSectionsByIntent(intent: string): ContentSection[] {
  return SERVICE_GUIDE_SECTIONS.filter(section => 
    section.relatedIntents.includes(intent)
  );
}

/**
 * Get all unique keywords from all sections
 */
export function getAllKeywords(): string[] {
  const keywords = new Set<string>();
  SERVICE_GUIDE_SECTIONS.forEach(section => {
    section.keywords.forEach(keyword => keywords.add(keyword));
  });
  return Array.from(keywords);
}

/**
 * Search sections by keyword
 */
export function searchSectionsByKeyword(keyword: string): ContentSection[] {
  const lowerKeyword = keyword.toLowerCase();
  return SERVICE_GUIDE_SECTIONS.filter(section =>
    section.keywords.some(k => k.toLowerCase().includes(lowerKeyword)) ||
    section.title.toLowerCase().includes(lowerKeyword) ||
    section.content.toLowerCase().includes(lowerKeyword)
  );
}

/**
 * Get total content statistics
 */
export function getContentStats(): {
  totalSections: number;
  totalSubsections: number;
  totalCharacters: number;
  estimatedTokens: number;
  categories: Record<SectionCategory, number>;
} {
  let totalSubsections = 0;
  let totalCharacters = 0;
  const categories: Partial<Record<SectionCategory, number>> = {};

  SERVICE_GUIDE_SECTIONS.forEach(section => {
    totalCharacters += section.content.length;
    totalSubsections += section.subsections?.length || 0;
    
    section.subsections?.forEach(sub => {
      totalCharacters += sub.content.length;
    });

    categories[section.category] = (categories[section.category] || 0) + 1;
  });

  return {
    totalSections: SERVICE_GUIDE_SECTIONS.length,
    totalSubsections,
    totalCharacters,
    estimatedTokens: Math.ceil(totalCharacters / 4),
    categories: categories as Record<SectionCategory, number>,
  };
}

/**
 * Flatten all content into chunks for indexing
 * Returns array of content strings with metadata
 */
export function flattenContentForIndexing(): Array<{
  id: string;
  content: string;
  sectionTitle: string;
  category: SectionCategory;
  pageNumber: number;
  keywords: string[];
  subsectionLabel?: string;
}> {
  const chunks: Array<{
    id: string;
    content: string;
    sectionTitle: string;
    category: SectionCategory;
    pageNumber: number;
    keywords: string[];
    subsectionLabel?: string;
  }> = [];

  SERVICE_GUIDE_SECTIONS.forEach(section => {
    // Add main section content if substantial
    if (section.content.length > 100) {
      chunks.push({
        id: section.id,
        content: section.content,
        sectionTitle: section.title,
        category: section.category,
        pageNumber: section.pageNumber,
        keywords: section.keywords,
      });
    }

    // Add subsections
    section.subsections?.forEach(subsection => {
      chunks.push({
        id: subsection.id,
        content: subsection.content,
        sectionTitle: section.title,
        category: section.category,
        pageNumber: section.pageNumber,
        keywords: section.keywords,
        subsectionLabel: subsection.label,
      });
    });
  });

  return chunks;
}
