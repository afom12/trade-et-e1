import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { towerEnquiryUpdateSchema, towerInvestorEnquirySchema } from "../lib/validation/tower-investment";

const valid = { fullName:"Aster Bekele", email:"ASTER@example.com", phone:"+251911000000", country:"Ethiopia", organization:"Example Capital", jobTitle:"Director", investmentCategory:"Equity investment", partnershipPreference:"Strategic investor", investmentCapacity:"USD 1–5 million", message:"We would like to discuss the proposed development.", consentAccepted:true };

describe("tower investor enquiry validation",()=>{
  it("normalizes and accepts a complete enquiry",()=>{const parsed=towerInvestorEnquirySchema.parse(valid);assert.equal(parsed.email,"aster@example.com")});
  it("rejects unknown categories and missing consent",()=>{assert.equal(towerInvestorEnquirySchema.safeParse({...valid,investmentCategory:"Guaranteed return",consentAccepted:false}).success,false)});
  it("requires at least one admin update",()=>{assert.equal(towerEnquiryUpdateSchema.safeParse({}).success,false);assert.equal(towerEnquiryUpdateSchema.safeParse({status:"CONTACTED"}).success,true)});
});
