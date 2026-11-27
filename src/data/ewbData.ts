/**
 * Test configuration and domain constants for Outward E-Way Bills automation.
 * Supports dynamic server selection via env.
 */

import { env } from '../config/env.js';

export interface TransportDetails {
  vehicleNumber: string;
  state: string;
  place: string;
}

export interface EWBTestDataConfig {
  orgName: string;
  tenant: string;
  appName: string;
  appCategory: string;
  transformationName: string;
  eWaybillTestData: string;
  consolidatedEWBTestData: string;
  eWBErrorReportTestData: string;
  panIndiaTestData: string;
  defaultTransportDetails: TransportDetails;
  status: {
    generated: string;
    newOrInProgress: string;
  };
}

export const EWB_DATA: EWBTestDataConfig = {
  orgName: env.orgName,
  tenant: env.tenant,
  appName: 'Outward E-Way Bills',
  appCategory: ' enInvoice ',
  transformationName: 'E-waybill-Inbound-1.03',
  eWaybillTestData: env.testData.eWaybillTestData,
  consolidatedEWBTestData: env.testData.consolidatedEWBTestData,
  eWBErrorReportTestData: env.testData.eWBErrorReportTestData,
  panIndiaTestData: env.testData.panIndiaTestData,
  defaultTransportDetails: {
    vehicleNumber: 'AP39CC7832',
    state: 'Andhra Pradesh',
    place: 'Vishakapatnam',
  },
  status: {
    generated: ' Generated ',
    newOrInProgress: ' New or Inprogress ',
  },
};
