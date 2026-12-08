import { AfterViewInit, Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { Subject, lastValueFrom, min } from 'rxjs';
import { Facilities } from 'src/app/models/facilities';
import { NomineeDetails } from 'src/app/models/nominee-details';
import { BasicInfo } from 'src/app/models/basicInfo';
import { TermDeposite } from 'src/app/models/term-deposite';
import { ApiService } from 'src/app/service/api.service';
import { PDFDocument } from 'pdf-lib';
import { PersonalInfo } from 'src/app/models/personal-info';
import { Financial } from 'src/app/models/financial';
import { Property } from 'src/app/models/property';
// import { LoanInfo } from 'src/app/models/loan-info';
// import { OtherBankAccount } from 'src/app/models/other-bank-account';
import { ImageData } from 'src/app/models/image-data';
const html2pdf = require('html2pdf.js');
import { HttpClient } from '@angular/common/http';
import { Documents } from 'src/app/models/documents';

@Component({
  selector: 'app-form',
  templateUrl: './form.component.html',
  styleUrls: ['./form.component.css']
})
export class FormComponent implements OnInit, AfterViewInit {
  @Input() APPLICANT_ID!: number;

  @Output() pdfButtonLoading: EventEmitter<boolean> = new EventEmitter<boolean>();

  basicInfo: BasicInfo = new BasicInfo();
  depositInfo: TermDeposite = new TermDeposite();
  serviceInfo: Facilities = new Facilities();
  nominationInfo: NomineeDetails[] = [];

  ApplicantPersonal: any[] = []
  ApplicantFinancial: Financial[] = []
  ApplicantProperty: Property[] = []
  // ApplicantLoanInfo: LoanInfo[] = []
  // ApplicantOtherBank: OtherBankAccount[] = []




  ApplicantPhoto: ImageData[] = [];
  documentData: Documents[] = [];

  branchData: any;

  makerUserData: any = {
    NAME: ''
  };
  checkerUserData: any = {
    NAME: ''
  };



  PHOTOS: any[] = [];
  SIGNATURES: any[] = [];

  account_type: Record<string, any> = {
    'A': 'Saving',
    'B': 'Janata Deposite',
    'C': 'Current Account',
    'D': 'Fixed Deposit',
    'E': 'Fixed Deposit (Reinvestment)',
    'F': "Recurring Deposit",
    'G': "Pigmy Deposit",
    'H': "Other"
  }

  religion: Record<string, any> = {
    "A": "Hindu",
    "B": "Muslim",
    "C": "Sikh",
    "D": "Christian",
    "E": "Buddist",
    "F": "Zoroastrian",
    "G": "Other"
  }

  caste: Record<string, any> = {
    "A": "General",
    "B": "OBC",
    "C": "SC",
    "D": "ST",
    "E": "NT",
    "F": "VJNT",
    "G": "Other"
  }


  education: Record<string, any> = {
    "S": "10th class",
    "H": "12th class",
    "D": "Degree",
    "G": "Graduate",
    "P": "Post Graduate",
    "O": "Other"
  }

  income: Record<string, any> = {
    "A": "Upto ₹60000",
    "B": "₹60001 to ₹120000",
    "C": "₹120001 to ₹240000",
    "D": "₹240001 to ₹360000",
    "E": "₹360001 to ₹600000",
    "F": "₹600001 to ₹1200000",
    "G": "₹1200001 to ₹1800000",
    "H": "Above ₹1800001",

  }

  residential_status: Record<string, any> = {
    "A": "Owned",
    "B": "Rented",
    "C": "Occupied"
  }

  relation: Record<string, any> = {
    'A': 'Father',
    'B': 'Mother',
    'C': 'Brother',
    'D': 'Sister',
    'E': 'Son',
    'F': 'Daughter',
    'G': 'Husband',
    'H': 'Wife',
    'I': 'Grand Father',
    'J': 'Grand Mother',
    'K': 'Aunty',
    'L': 'Cousin',
    'M': 'Daughter in law',
    'N': 'Father in law',
    'O': 'Friend',
    'P': 'Grand Daughter',
    'Q': 'Grand Son',
    'R': 'Mother in law',
    'S': 'Nephew',
    'T': 'Uncle',
    'U': 'Sister in law',
    'V': 'Other'
  }
  account_operation: Record<string, any> = {
    "A": "Individual",
    "B": "Joint",
    "C": "Either or Survivor",
    "D": "Formar of Survivor",
    "E": "Any One",
    "F": "Any Two"
  }

  interest_payout: Record<string, any> = {
    "M": "Monthly",
    "Q": "Quarterly",
    "H": "Half Yearly",
    "Y": "Yearly",
    "O": "On Maturity"
  }

  work: Record<string, any> = {
    "E": "Employee",
    "S": "Self Employeed",
    "B": "Business",
    "R": "Retired",
    "T": "Student",
    "H": "House Wife",
    "O": "Other"
  }

  employee: Record<string, any> = {
    "P": "Public Company",
    "E": "Private Company",
    "C": "Centeral/State Goverment",
    "M": "Multi-Purpose Company",
    "J": "Private Job",
    "O": "Other",
    " ": "None"
  }

  proprieter: Record<string, any> = {
    "C": "CA",
    "D": "Doctor",
    "A": "Advisor",
    "T": "Trader",
    "E": "Engineer",
    "V": "Advocate",
    "S": "Software",
    "O": "Other",
    " ": "None"
  }

  customer_type: Record<string, any> = {
    "A": "Mr.",
    "B": "Mrs.",
    "C": "Miss.",
    "D": "Mast.",
    "E": "Smt.",
    "F": "M/s.",
    "G": "Mx."
  }

  risk_type: Record<string, any> = {
    "A": "High Risk 1",
    "B": "Medium Risk 2",
    "C": "Low Risk 3",
  }

  gender: Record<string, any> = {
    'M': "Male",
    'F': "Female",
    'T': "Transgender"
  }


  profession: Record<string, any> = {
    'A': 'Employee',
    'B': 'Self Employeed',
    'C': 'Business',
    'D': 'Retired',
    'E': 'Student',
    'F': 'House Wife',
    'G': 'Other',
    ' ': ' '
  };


  nature_of_service: Record<string, any> = {
    'A': 'Central/State Government',
    'B': 'Private Company',
    ' ': ' '
  };

  self_employed: Record<string, any> = {
    'A': 'CA',
    'B': 'Doctor',
    'C': 'Advisor',
    'D': 'Trader',
    'E': 'Engineer',
    'F': 'Advocate',
    'G': 'Software',
    'H': 'Other',
    ' ': ' '
  };

  nature_of_business: Record<string, any> = {
    'A': 'Agriculture',
    'B': 'Trader',
    'C': 'Manufacture',
    'D': 'Retailer',
    'E': 'Wholesaler',
    'F': 'Businessman',
    ' ': ' '
  };

  source_of_fund: Record<string, any> = {
    'A': 'Business income',
    'B': 'Commission Income',
    'C': 'Salary Income',
    'D': 'Rent Income',
    'E': 'Agri Income',
    'F': 'Pension Income',
    'G': 'Family Income',
    ' ': 'None'
  };

  consent_options: Record<string, any> = {
    "A": "Yes",
    "B": "No",
    "C": "Not Applicable"
  }

  constructor(private api: ApiService) { }

  ngOnInit(): void {
    if (this.APPLICANT_ID) {
      this.getAllData();
      this.convertImageUrlToBase64();
    }
  }
  ngAfterViewInit(): void {

  }


  MASTERS = [
    { id: 2, data: <any>[], name: "title", valueField: "ID", lableField: "NAME" },
    { id: 3, data: <any>[], name: "occupation", valueField: "OCCUPATIONID", lableField: "OCCUPATIONDESC" },
    { id: 4, data: <any>[], name: "address proof", valueField: "ADDPROOFID", lableField: "ADDPROOFDESC" },
    { id: 5, data: <any>[], name: "id proof", valueField: "IDTPROOFID", lableField: "IDTPROOFDESC" },
    { id: 6, data: <any>[], name: "risk category", valueField: "CAT_CODE", lableField: "CAT_DESC" },
    { id: 13, data: <any>[], name: "state", valueField: "ID", lableField: "STATEDESC" },
    { id: 14, data: <any>[], name: "district", valueField: "ID", lableField: "DISTRICTDESC" },
    { id: 15, data: <any>[], name: "taluka", valueField: "ID", lableField: "TALUKADESC" },
    { id: 16, data: <any>[], name: "city", valueField: "ID", lableField: "CITYDESC" },
    { id: 17, data: <any>[], name: "area", valueField: "ID", lableField: "AREADESC" },
    { id: 18, data: <any>[], name: "scheme", valueField: "SMP_CODE", lableField: "SMP_NAME" },
    { id: 19, data: <any>[], name: "constitution", valueField: "OWP_CODE", lableField: "OWP_DESC" },
    { id: 21, data: <any>[], name: "operation", valueField: "OPRINSTID", lableField: "OPRINSTDTLS" },
    { id: 22, data: <any>[], name: "payment instruction", valueField: "PAYINSTID", lableField: "PAYINSTDTLS" },
    { id: 8, data: <any>[], name: "religion", valueField: "REL_CD", lableField: "REL_DESC" },
    { id: 9, data: <any>[], name: "caste", valueField: "CST_CD", lableField: "CST_NM" },
    { id: 23, data: <any>[], name: "minimum_balance_category", valueField: "ID", lableField: "MBC_CTGDESC" },
    { id: 7, data: <any>[], name: "special_category", valueField: "SCP_CTGCD", lableField: "SCP_DESCR" },
    { id: 26, data: <any>[], name: "disability_type", valueField: "CODE", lableField: "TYPEOFIMPAIRMENT" },
  ]

  formSpinning: boolean = true;

  async getMasters() {
    for (let i = 0; i < this.MASTERS.length; i++) {
      let result = await lastValueFrom(this.api.getMasters(this.MASTERS[i].id));

      if (result['code'] == 200 && result["data"].length > 0) {
        this.MASTERS[i].data = result['data'];
      }

    }
    this.mapMasters();
    this.casteReflection();

    console.log('MASTERS', this.MASTERS);
    console.log('Title Master Data (Index 0):', this.MASTERS[0]); // Debugging
    console.log('Basic Info Customer Types:', this.basicInfo.CUSTOMER_TYPE_1, this.basicInfo.CUSTOMER_TYPE_2, this.basicInfo.CUSTOMER_TYPE_3);


  }



  applicantPersonalMasterData = {
    occupation: "",
    address_proof: "",
    nature_of_service: "",
    self_employed: "",

    risk_cat: "",
    permanent_state: "",
    permanent_area: "",
    permanent_dist: "",
    permanent_taluka: "",
    permanent_city: "",

    current_state: "",
    current_area: "",
    current_dist: "",
    current_taluka: "",
    current_city: "",
    operation: "",

    religion: "",
    caste: "",
    scheme: "",
    minimum_balance_category: "",
    special_category: "",
    customer_type: "",
    nature_of_business: "",
    source_of_fund: ""
  }

  casteReflection() {
    let res = this.MASTERS[15].data.filter((value: any) => { return value["CST_CD"] == this.ApplicantPersonal[0].CASTE && value["CST_RELGCD"] == this.ApplicantPersonal[0].RELIGION });
    if (res.length > 0) {
      this.applicantPersonalMasterData["caste"] = res[0]["CST_NM"];
    }
    else {
      this.applicantPersonalMasterData["caste"] = "";
    }
  }

  mapMasters() {
    if (this.ApplicantPersonal && this.ApplicantPersonal.length > 0) {
      this.assignValueFromMaster(this.filterValues(1, this.ApplicantPersonal[0].PROFESSION), "occupation");
      this.assignValueFromMaster(this.filterValues(5, Number(this.ApplicantPersonal[0].PERMANENT_STATE)), "permanent_state");
      this.assignValueFromMaster(this.filterValues(9, Number(this.ApplicantPersonal[0].PERMANENT_AREA)), "permanent_area");
      this.assignValueFromMaster(this.filterValues(6, Number(this.ApplicantPersonal[0].PERMANENT_DISTRICT)), "permanent_dist");
      this.assignValueFromMaster(this.filterValues(7, Number(this.ApplicantPersonal[0].PERMANENT_TALUKA)), "permanent_taluka");
      this.assignValueFromMaster(this.filterValues(8, Number(this.ApplicantPersonal[0].PERMANENT_CITY)), "permanent_city");

      this.assignValueFromMaster(this.filterValues(5, Number(this.ApplicantPersonal[0].CURRENT_STATE)), "current_state");
      this.assignValueFromMaster(this.filterValues(9, Number(this.ApplicantPersonal[0].CURRENT_AREA)), "current_area");
      this.assignValueFromMaster(this.filterValues(6, Number(this.ApplicantPersonal[0].CURRENT_DISTRICT)), "current_dist");
      this.assignValueFromMaster(this.filterValues(7, Number(this.ApplicantPersonal[0].CURRENT_TALUKA)), "current_taluka");
      this.assignValueFromMaster(this.filterValues(8, Number(this.ApplicantPersonal[0].CURRENT_CITY)), "current_city");

      this.assignValueFromMaster(this.filterValues(2, this.ApplicantPersonal[0].PERMANENT_ADDRESS_PROOF), "address_proof");

      this.assignValueFromMaster(this.filterValues(4, this.ApplicantPersonal[0].RISK_CATEGORY), "risk_cat");

      this.assignValueFromMaster(this.filterValues(12, this.depositInfo.ACCOUNT_OPERATION), "operation");

      this.assignValueFromMaster(this.filterValues(16, this.depositInfo.MINIMUM_BALANCE_CATEGORY), "minimum_balance_category");

      this.assignValueFromMaster(this.filterValues(17, this.ApplicantPersonal[0].SPECIAL_CATEGORY), "special_category");

      this.assignValueFromMaster(this.filterValues(14, this.ApplicantPersonal[0].RELIGION), "religion");

      this.assignValueFromMaster(this.filterValues(0, this.basicInfo.CUSTOMER_TYPE_1), "customer_type");

      this.assignValueFromMaster(this.filterValues(15, this.ApplicantPersonal[0].CASTE), "caste");

      this.applicantPersonalMasterData.nature_of_service = this.getServiceLabel(this.ApplicantPersonal[0].NATURE_OF_SERVICE);
      this.applicantPersonalMasterData.self_employed = this.getSelfEmployedLabel(this.ApplicantPersonal[0].SELF_EMPLOYED);
      this.applicantPersonalMasterData.nature_of_business = this.getBusinessLabel(this.ApplicantPersonal[0].NATURE_OF_BUSINESS);
      this.applicantPersonalMasterData.source_of_fund = this.getFundLabel(this.ApplicantPersonal[0].SOURCE_OF_FUNDS);
    }

    let schemeObj = this.MASTERS[10].data.find((v: any) => v.SMP_CODE == this.depositInfo.SCHEME_CODE);
    this.applicantPersonalMasterData.scheme = schemeObj ? schemeObj.SMP_NAME : '';

    console.log(this.applicantPersonalMasterData)
  }

  isMinor(): boolean {
    if (this.basicInfo) {
      const isMin: any = this.basicInfo['IS_MINOR'];
      if (isMin === true || isMin == 1 || isMin === '1' || isMin === 'true') {
        return true;
      }
      const age1 = Number(this.basicInfo['AGE_1']);
      if (age1 > 0 && age1 < 18) {
        return true;
      }
      if (this.basicInfo['applicants'] && Array.isArray(this.basicInfo['applicants']) && this.basicInfo['applicants'].length > 0) {
        const firstApp = this.basicInfo['applicants'][0];
        const appMinor: any = firstApp ? firstApp['IS_MINOR'] : null;
        if (appMinor === true || appMinor == 1 || appMinor === '1' || appMinor === 'true') {
          return true;
        }
        const appAge = Number(firstApp ? firstApp['AGE'] : 0);
        if (appAge > 0 && appAge < 18) {
          return true;
        }
      }
    }

    if (this.ApplicantPersonal && this.ApplicantPersonal.length > 0) {
      const p1: any = this.ApplicantPersonal[0];
      const p1Minor: any = p1 ? p1['IS_MINOR'] : null;
      if (p1Minor === true || p1Minor == 1 || p1Minor === '1' || p1Minor === 'true') {
        return true;
      }
      const p1Age = Number(p1 ? (p1['AGE'] || p1['AGE_1']) : 0);
      if (p1Age > 0 && p1Age < 18) {
        return true;
      }
    }

    if (this.applicantPersonalMasterData && this.applicantPersonalMasterData.scheme) {
      if (this.applicantPersonalMasterData.scheme.toLowerCase().includes('minor')) {
        return true;
      }
    }

    return false;
  }

  isJoint(): boolean {
    if (this.isMinor()) {
      return false;
    }
    const no = this.basicInfo ? Number(this.basicInfo['NO_OF_APPLICANT']) : 0;
    if (no > 1) return true;
    if (this.ApplicantPersonal && this.ApplicantPersonal.length > 1) return true;
    return false;
  }

  getSchemeSuffix(): string {
    const hasScheme = !!(this.applicantPersonalMasterData && this.applicantPersonalMasterData.scheme);
    const prefix = hasScheme ? ' ' : '';
    if (this.isMinor()) {
      return prefix + '(minor)';
    }
    if (this.isJoint()) {
      return prefix + '(joint)';
    }
    return '';
  }

  allowedTypes!: "caste" | "religion" | "operation" | "risk_cat" | "address_proof" | "occupation" | "permanent_state" | "permanent_area" | "permanent_dist" | "permanent_taluka" | "permanent_city" | "current_state" | "current_area" | "current_dist" | "current_taluka" | "current_city" | "minimum_balance_category" | "special_category" | "scheme" | "customer_type" | "nature_of_business" | "source_of_fund" | "nature_of_service" | "self_employed";

  // assignValueFromMaster(res: any, label: typeof this.allowedTypes) {

  //   this.applicantPersonalMasterData[label] = res;
  //   console.log(res);

  // }
  //   assignValueFromMaster(res: any[], label: typeof this.allowedTypes) {

  //   if (res && res.length > 0) {
  //     this.applicantPersonalMasterData[label] =
  //       res[0].NAME || res[0].RELIGION || res[0].CST_NM || '';
  //   } else {
  //     this.applicantPersonalMasterData[label] = '';
  //   }
  // }



  assignValueFromMaster(res: any, label: typeof this.allowedTypes) {
    // Fix: Directly assign the result string from filterValues to the master data object
    // Previous logic incorrectly expected an array of objects
    this.applicantPersonalMasterData[label] = res;
  }


  filterValues(index: any, pro_value: any) {
    let res = this.MASTERS[index].data.filter((value: any) => {
      return (
        value[this.MASTERS[index].valueField] == pro_value ||
        (this.MASTERS[index].valueField === 'ID' && (value['id'] == pro_value || value['MINBALCTG'] == pro_value))
      );
    });
    console.log(res, pro_value, this.MASTERS[index].data, this.MASTERS[index].valueField);
    if (res.length > 0) {
      return res[0][this.MASTERS[index].lableField] || res[0]['MBC_CTGDESC'] || res[0]['MINBALCTG_DESCR'] || '';
    }
    else {
      return "";
    }
  }

  getServiceLabel(code: string): string {
    if (!code) return '';
    const key = String(code).trim();
    return this.nature_of_service[key as keyof typeof this.nature_of_service] || '';
  }

  getSelfEmployedLabel(code: string): string {
    if (!code) return '';
    const key = String(code).trim();
    return this.self_employed[key as keyof typeof this.self_employed] || '';
  }

  getBusinessLabel(code: string): string {
    if (!code) return '';
    const key = String(code).trim();
    return this.nature_of_business[key as keyof typeof this.nature_of_business] || '';
  }

  getFundLabel(code: string): string {
    if (!code) return '';
    const key = String(code).trim();
    return this.source_of_fund[key as keyof typeof this.source_of_fund] || '';
  }

  getDisabilityCategory(applicant: any): 'blindness' | 'deaf' | 'locomotor' | 'mental' | 'other' | '' {
    if (!applicant || !applicant.IS_DISABLED) return '';
    const raw = String(applicant.TYPE_OF_DISABILITY ?? '').trim();
    if (!raw) return 'other';

    const list = this.MASTERS?.[18]?.data;
    let label = raw;
    if (Array.isArray(list) && list.length > 0) {
      const matched = list.find(
        (m: any) =>
          String(m?.CODE ?? '').trim().toLowerCase() === raw.toLowerCase() ||
          String(m?.ID ?? '').trim().toLowerCase() === raw.toLowerCase() ||
          String(m?.IMP_CODE ?? '').trim().toLowerCase() === raw.toLowerCase()
      );
      if (matched) {
        label = String(matched.TYPEOFIMPAIRMENT || matched.IMP_NAME || matched.NAME || raw).trim();
      }
    }

    const upper = raw.toUpperCase();
    const lowerLabel = label.toLowerCase();
    if (upper === 'A' || upper === '1' || lowerLabel.includes('blind')) return 'blindness';
    if (upper === 'B' || upper === '3' || lowerLabel.includes('deaf') || lowerLabel.includes('hearing')) return 'deaf';
    if (upper === 'C' || upper === '4' || lowerLabel.includes('locomotor')) return 'locomotor';
    if (
      upper === 'D' ||
      upper === '7' ||
      upper === '8' ||
      upper === '19' ||
      lowerLabel.includes('mental') ||
      lowerLabel.includes('intellectual') ||
      lowerLabel.includes('autism')
    ) {
      return 'mental';
    }
    return 'other';
  }

  isDisabilityCategory(applicant: any, category: 'blindness' | 'deaf' | 'locomotor' | 'mental' | 'other'): boolean {
    return this.getDisabilityCategory(applicant) === category;
  }


  save() {

    const img = new Image();
    img.src = this.base64Image;
    img.onload = () => {
      this.generatePDF();
    };
    // this.generatePDF();
  }


  async getAllData() {
    this.formSpinning = true;
    try {
      await lastValueFrom(this.getPersonal());
      await lastValueFrom(this.getDeposit());
      await lastValueFrom(this.getApplicantPersonal());
      await this.getMasters();

      // Parallelize remaining calls
      await Promise.all([
        lastValueFrom(this.getNominee()),
        lastValueFrom(this.getService()),
        lastValueFrom(this.getApplicantFinancial()),
        lastValueFrom(this.getApplicantProperty()),
        lastValueFrom(this.getApplicantPhoto()),
        lastValueFrom(this.getDocuments())
      ]);

      console.log("All data loaded successfully");
    } catch (error) {
      console.error("Error loading form data:", error);
    } finally {
      this.formSpinning = false;
    }
  }

  getPersonal() {
    let personal: Subject<any> = new Subject();
    this.api.getBasic(this.APPLICANT_ID).subscribe({
      next: (res) => {
        if (res['code'] == 200 && res['data'].length > 0) {
          this.basicInfo = res['data'][0];
          if (this.basicInfo['APPLICANTS_DATA']) {
            let applicants = this.basicInfo['APPLICANTS_DATA'];
            if (typeof applicants === 'string') {
              try {
                applicants = JSON.parse(applicants);
              } catch (e) {
                applicants = [];
              }
            }
            this.basicInfo['applicants'] = applicants;
            applicants.forEach((applicant: any, index: number) => {
              const i = index + 1;
              if (i == 1) {
                this.basicInfo[`PRIMARY_APPLICANT_FIRST_NAME`] = applicant.FIRST_NAME;
                this.basicInfo[`PRIMARY_APPLICANT_MIDDLE_NAME`] = applicant.MIDDLE_NAME;
                this.basicInfo[`PRIMARY_APPLICANT_LAST_NAME`] = applicant.LAST_NAME;
              } else {
                this.basicInfo[`APPLICANT${i}_FIRST_NAME`] = applicant.FIRST_NAME;
                this.basicInfo[`APPLICANT${i}_MIDDLE_NAME`] = applicant.MIDDLE_NAME;
                this.basicInfo[`APPLICANT${i}_LAST_NAME`] = applicant.LAST_NAME;
              }
              this.basicInfo[`AADHAAR_NO_${i}`] = applicant.AADHAAR_NO;
              this.basicInfo[`PAN_NUMBER${i > 1 ? i : ''}`] = applicant.PAN_NUMBER;
              this.basicInfo[`CUSTOMER_ID_${i}`] = applicant.CUSTOMERID || applicant.CUSTOMER_ID;
              this.basicInfo[`CKYC_NUMBER_${i}`] = applicant.CKYC_NUMBER;
              this.basicInfo[`VOTER_ID_${i}`] = applicant.VOTER_ID;
              this.basicInfo[`LICENSE_NO_${i}`] = applicant.LICENSE_NO;
              this.basicInfo[`DOB_${i}`] = applicant.DOB;
              this.basicInfo[`GENDER_${i}`] = applicant.GENDER;
              this.basicInfo[`MOBILE_${i}`] = applicant.MOBILE;
              this.basicInfo[`AGE_${i}`] = applicant.AGE;
              this.basicInfo[`OTP_AUTH_${i}`] = applicant.OTP_AUTH;
              this.basicInfo[`IS_OLD_CUSTOMER_${i}`] = applicant.IS_OLD_CUSTOMER;
              this.basicInfo[`CUSTOMER_TYPE_${i}`] = applicant.CUSTOMER_TYPE;
            });
          }
          this.getBranchData();
          this.getUserMaker();
          this.getUserChecker();
          personal.next(200);
        }
        else {
          personal.next(res);
        }
      },
      error: (err) => {
        personal.error(err);
      },
      complete: () => {
        personal.complete();
      }
    });
    return personal;
  }

  getDeposit() {
    let deposit: Subject<any> = new Subject();
    this.api.getDeposite(this.APPLICANT_ID).subscribe({
      next: (res) => {
        if (res['code'] == 200 && res['data'].length > 0) {
          this.depositInfo = res['data'][0];
          this.changeCatagory();
          deposit.next(200);
        }
        else {
          deposit.next(res);
        }
      },
      error: (err) => {
        deposit.error(err);
      },
      complete: () => {
        deposit.complete();
      }
    });
    return deposit;
  }

  catagoryA = false;
  catagoryB = false;

  getAccountCatA() {
    let con = (['A', 'B', 'G', 'C', 'H'].indexOf(this.depositInfo.ACCOUNT_TYPE) + 1) ? true : false;

    this.catagoryA = con
  }

  getAccountCatB() {
    let con = (['D', 'E', 'F'].indexOf(this.depositInfo.ACCOUNT_TYPE) + 1) ? true : false;

    this.catagoryB = con
  }

  changeCatagory() {
    this.getAccountCatA();
    this.getAccountCatB();
  }

  getService() {
    let service: Subject<any> = new Subject();
    this.api.getService(this.APPLICANT_ID).subscribe({
      next: (res) => {
        if (res['code'] == 200 && res['data'].length > 0) {
          this.serviceInfo = res['data'][0];
          console.log("service info:", this.serviceInfo);

          service.next(200);
        }
        else {
          service.next(res);
        }
      },
      error: (err) => {
        service.error(err);
      },
      complete: () => {
        service.complete();
      }
    });
    return service;
  }

  getNominee() {
    let nominee: Subject<any> = new Subject();
    this.api.getNominee(this.APPLICANT_ID).subscribe({
      next: (res) => {
        if (res['code'] == 200 && res['data'].length > 0) {
          this.nominationInfo = res['data'];
          console.log("nominee info:", this.nominationInfo);
          nominee.next(200);
        }
        else {
          nominee.next(res);
        }
      },
      error: (err) => {
        nominee.error(err);
      },
      complete: () => {
        nominee.complete();
      }
    });
    return nominee;
  }

  private filterByActiveApplicants<T>(rows: T[]): T[] {
    const list = Array.isArray(rows) ? rows : [];
    const maxApplicants = Number(this.basicInfo?.NO_OF_APPLICANT || 0);
    return (maxApplicants > 0
      ? list.filter((r: any) => !r?.APPLICANT_NO || Number(r.APPLICANT_NO) <= maxApplicants)
      : list
    ).sort((a: any, b: any) => Number((a as any)?.APPLICANT_NO || 0) - Number((b as any)?.APPLICANT_NO || 0));
  }

  getApplicantPersonal() {
    let applicantPersonal: Subject<any> = new Subject();
    this.api.getAllAplicant(this.APPLICANT_ID).subscribe({
      next: (res) => {
        if (res['code'] == 200 && res['data'].length > 0) {
          this.ApplicantPersonal = this.filterByActiveApplicants(res['data']);
          console.log("applicant personal:", this.ApplicantPersonal);
          this.getOVD();
          applicantPersonal.next(200);
        }
        else {
          applicantPersonal.next(res);
        }
      },
      error: (err) => {
        applicantPersonal.error(err);
      },
      complete: () => {
        applicantPersonal.complete();
      }
    });
    return applicantPersonal;
  }

  getApplicantFinancial() {
    let applicantFinancial: Subject<any> = new Subject();
    this.api.getAllFinancial(this.APPLICANT_ID).subscribe({
      next: (res) => {
        if (res['code'] == 200 && res['data'].length > 0) {
          this.ApplicantFinancial = this.filterByActiveApplicants(res['data']);
          console.log("applicant financial:", this.ApplicantFinancial);
          applicantFinancial.next(200);
        }
        else {
          applicantFinancial.next(res);
        }
      },
      error: (err) => {
        applicantFinancial.error(err);
      },
      complete: () => {
        applicantFinancial.complete();
      }
    });
    return applicantFinancial;
  }

  getApplicantProperty() {
    let applicantProperty: Subject<any> = new Subject();
    this.api.getAllProperty(this.APPLICANT_ID).subscribe({
      next: (res) => {
        if (res['code'] == 200 && res['data'].length > 0) {
          this.ApplicantProperty = this.filterByActiveApplicants(res['data']);
          console.log("applicant property:", this.ApplicantProperty);
          applicantProperty.next(200);
        }
        else {
          applicantProperty.next(res);
        }
      },
      error: (err) => {
        applicantProperty.error(err);
      },
      complete: () => {
        applicantProperty.complete();
      }
    });
    return applicantProperty;
  }

  // getApplicantLoanInfo() {
  //   let applicantLoanInfo: Subject<any> = new Subject();
  //   this.api.getAllLoanInfo(this.APPLICANT_ID).subscribe({
  //     next: (res) => {
  //       if (res['code'] == 200 && res['data'].length > 0) {
  //         this.ApplicantLoanInfo = res['data'];
  //         console.log("applicant property:", this.ApplicantLoanInfo);
  //         applicantLoanInfo.next(200);
  //       }
  //       else {
  //         applicantLoanInfo.next(res);
  //       }
  //     },
  //     error: (err) => {
  //       applicantLoanInfo.error(err);
  //     },
  //     complete: () => {
  //       applicantLoanInfo.complete();
  //     }
  //   });
  //   return applicantLoanInfo;
  // }

  // getApplicantOtherAccount() {
  //   let applicantOtherAccount: Subject<any> = new Subject();
  //   this.api.getAllOtherAccount(this.APPLICANT_ID).subscribe({
  //     next: (res) => {
  //       if (res['code'] == 200 && res['data'].length > 0) {
  //         this.ApplicantOtherBank = res['data'];
  //         console.log("applicant property:", this.ApplicantOtherBank);
  //         applicantOtherAccount.next(200);
  //       }
  //       else {
  //         applicantOtherAccount.next(res);
  //       }
  //     },
  //     error: (err) => {
  //       applicantOtherAccount.error(err);
  //     },
  //     complete: () => {
  //       applicantOtherAccount.complete();
  //     }
  //   });
  //   return applicantOtherAccount;
  // }

  getApplicantPhoto() {
    let applicantPhoto: Subject<any> = new Subject();
    this.api.getAllApplicantPhoto(this.APPLICANT_ID).subscribe({
      next: (res) => {
        if (res['code'] == 200 && res['data'].length > 0) {
          this.ApplicantPhoto = this.filterByActiveApplicants(res['data']);
          applicantPhoto.next(200);
        }
        else {
          applicantPhoto.next(res);
        }
      },
      error: (err) => {
        applicantPhoto.error(err);
      },
      complete: () => {
        applicantPhoto.complete();
      }
    });
    return applicantPhoto;
  }

  getDocuments() {
    this.PHOTOS = [];
    this.SIGNATURES = [];
    let document: Subject<any> = new Subject();
    this.api.getDocument(this.APPLICANT_ID, null).subscribe({
      next: (res) => {
        if (200 == res.code && res.data.length > 0) {
          this.documentData = this.filterByActiveApplicants(res.data);
          const maxApplicants = Math.max(this.ApplicantPersonal ? this.ApplicantPersonal.length : 1, 1);
          this.PHOTOS = new Array(maxApplicants).fill('');
          this.SIGNATURES = new Array(maxApplicants).fill('');

          for (let document of this.documentData) {
            const appIdx = (document.APPLICANT_NO ? Number(document.APPLICANT_NO) - 1 : 0);
            if (document.DOCUMENT_NAME == 'Applicant Photo') {
              if (appIdx >= 0) {
                while (this.PHOTOS.length <= appIdx) this.PHOTOS.push('');
                this.PHOTOS[appIdx] = document.IMAGE_DATA;
              }
            }
            if (document.DOCUMENT_NAME == 'Signature' || document.DOCUMENT_NAME == 'Sign' || document.DOCUMENT_NAME == 'Applicant Signature') {
              if (appIdx >= 0) {
                while (this.SIGNATURES.length <= appIdx) this.SIGNATURES.push('');
                this.SIGNATURES[appIdx] = document.IMAGE_DATA;
              }
            }
          }

          console.log("IMAGE DATA", this.PHOTOS, "SIGNATURE DATA", this.SIGNATURES)
          document.next(200)

        }

        else {
          document.next(res);
        }
      },
      error: err => {
        document.error(err)
      },

      complete: () => {
        document.complete()
      }
    })
    return document;

  }

  getBranchData() {
    this.api.getUserBranch(Number(this.basicInfo.CREATED_BRANCH_ID)).subscribe({
      next: (res) => {
        if (res['code'] == 200 && res['data'].length > 0) {
          this.branchData = res['data'][0]
        }
      }
    })
  }

  getUserMaker() {
    this.api.getUser({ user_id: this.basicInfo.MAKER_USER_ID }).subscribe({
      next: (res) => {
        if (res['code'] == 200 && res['data'].length > 0) {
          this.makerUserData = res['data'][0]
        }
      }
    })
  }

  getUserChecker() {
    if (this.basicInfo.CHACKER_USER_ID) {
      this.api.getUser({ user_id: this.basicInfo.CHACKER_USER_ID }).subscribe({
        next: (res) => {
          if (res['code'] == 200 && res['data'].length > 0) {
            this.checkerUserData = res['data'][0]
          }
        }
      })
    }

  }



  imageUrl = '../assets/Bank-Name-Shade.png';
  base64Image: string = '';

  convertImageUrlToBase64() {
    const img = new Image();
    img.src = this.imageUrl;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        this.base64Image = canvas.toDataURL('image/svg');
      } else {
        console.error('Canvas context is null. Unable to draw the image.');
      }
      this.base64Image = canvas.toDataURL('image/svg');
    };
  }

  async embedDocumentImage(pdfDoc: PDFDocument, imageDataSrc: string): Promise<any> {
    if (!imageDataSrc) return null;
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'Anonymous';
      img.onload = async () => {
        try {
          const canvas = document.createElement('canvas');
          const w = img.naturalWidth || img.width || 800;
          const h = img.naturalHeight || img.height || 600;
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            // Fill opaque white background so transparent pixels or alpha channels NEVER turn black in PDF
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);

            canvas.toBlob(async (blob) => {
              if (blob) {
                try {
                  const buf = await blob.arrayBuffer();
                  const embedded = await pdfDoc.embedJpg(buf);
                  resolve(embedded);
                } catch (e) {
                  try {
                    const buf = await blob.arrayBuffer();
                    const embeddedPng = await pdfDoc.embedPng(buf);
                    resolve(embeddedPng);
                  } catch (e2) {
                    resolve(null);
                  }
                }
              } else {
                resolve(null);
              }
            }, 'image/jpeg', 0.92);
          } else {
            resolve(null);
          }
        } catch (err) {
          resolve(null);
        }
      };
      img.onerror = async () => {
        try {
          let buffer: ArrayBuffer;
          if (imageDataSrc.startsWith('data:') || imageDataSrc.startsWith('http')) {
            const res = await fetch(imageDataSrc);
            buffer = await res.arrayBuffer();
          } else {
            const binaryStr = atob(imageDataSrc.split(',')[1] || imageDataSrc);
            const bytes = new Uint8Array(binaryStr.length);
            for (let i = 0; i < binaryStr.length; i++) {
              bytes[i] = binaryStr.charCodeAt(i);
            }
            buffer = bytes.buffer;
          }
          try {
            resolve(await pdfDoc.embedJpg(buffer));
          } catch (e) {
            try {
              resolve(await pdfDoc.embedPng(buffer));
            } catch (e2) {
              resolve(null);
            }
          }
        } catch (e) {
          resolve(null);
        }
      };

      img.src = imageDataSrc.startsWith('data:') || imageDataSrc.startsWith('http')
        ? imageDataSrc
        : 'data:image/jpeg;base64,' + imageDataSrc;
    });
  }

  async generatePDF() {

    const mergedPdfDoc = await PDFDocument.create();

    let imageDocs = this.documentData.filter(Pn =>
      Pn.FILE_TYPE !== "application/pdf" && Pn.DOCUMENT_NAME !== 'Applicant Photo'
    );
    let pdfArray = this.documentData.filter(Pn => "application/pdf" == Pn.FILE_TYPE && Pn.DOCUMENT_NAME != 'Applicant Photo');

    let embededImageRef: any[] = [];
    for (let Pn of imageDocs) {
      if (Pn.IMAGE_DATA) {
        const embeddedRef = await this.embedDocumentImage(mergedPdfDoc, Pn.IMAGE_DATA);
        if (embeddedRef) {
          embededImageRef.push(embeddedRef);
        }
      }
    }

    let totalImageArrayLength = embededImageRef.length;
    let pagesCount = Math.ceil(totalImageArrayLength / 6);
    let imageNo = 0;

    for (let i = 0; i < pagesCount; i++) {
      let page = mergedPdfDoc.addPage();

      let commonMargin = 15;
      let imageWidth = Math.trunc(page.getWidth() / 2) - commonMargin;
      let imageHeight = Math.trunc(page.getHeight() / 3) - 13;

      for (let j = 0; j < 6; j++) {
        let currentImg = embededImageRef[j + imageNo];
        if (currentImg) {

          if (j == 0) {
            page.drawImage(currentImg,
              { x: 10, y: (2 * (Math.trunc(page.getHeight() / 3))) + 5, width: imageWidth, height: imageHeight }
            );
          }
          else if (j == 1) {
            page.drawImage(currentImg,
              { x: Math.trunc(page.getWidth() / 2) + 5, y: (2 * (Math.trunc(page.getHeight() / 3))) + 5, width: imageWidth, height: imageHeight }
            );
          }
          else if (j == 2) {
            page.drawImage(currentImg,
              { x: 10, y: Math.trunc(page.getHeight() / 3) + 7, width: imageWidth, height: imageHeight }
            );
          }
          else if (j == 3) {
            page.drawImage(currentImg,
              { x: Math.trunc(page.getWidth() / 2) + 5, y: Math.trunc(page.getHeight() / 3) + 7, width: imageWidth, height: imageHeight }
            );
          }
          else if (j == 4) {
            page.drawImage(currentImg,
              { x: 10, y: 10, width: imageWidth, height: imageHeight }
            );
          }
          else if (j == 5) {
            page.drawImage(currentImg,
              { x: Math.trunc(page.getWidth() / 2) + 5, y: 10, width: imageWidth, height: imageHeight }
            );
          }

        }

      }

      imageNo += 6;

    }

    let pdfDataDoc: any[] = [];

    for (let Pn of pdfArray) {
      try {
        const pdfDataRes = await fetch(Pn.IMAGE_DATA);
        if (pdfDataRes.ok) {
          const pdfDataBuffer = await pdfDataRes.arrayBuffer();
          const loadedDoc = await PDFDocument.load(pdfDataBuffer);
          pdfDataDoc.push(loadedDoc);
        }
      } catch (err) {
        console.error("Failed to load PDF attachment:", err);
      }
    }

    let pdfDoc = await PDFDocument.create();
    for (let Pn of pdfDataDoc) {
      (await pdfDoc.copyPages(Pn, Pn.getPageIndices())).forEach($mergedPdfDoc => pdfDoc.addPage($mergedPdfDoc))
    };

    let fetchedFormData, formDataArrayBuffer, ir,
      formHtmlRef = document.getElementById("contentToConvert"),
      formPdfData = "";

    let options = {
      margin: .25, image: { type: "jpeg", quality: .98 },
      html2canvas: { scale: 3, useCORS: true }, pagebreak: { mode: ['css', 'legacy'], avoid: ['[nz-row]', '[nz-col]', '.border-all', '.ant-row'], after: [".page"] }, jsPDF: { unit: "in", format: "legal", orientation: "portrait" }
    }

    await html2pdf()
      .from(formHtmlRef)
      .set(options)
      .outputPdf()
      .then(function (Pn: any) {
        console.log(Pn), formPdfData = btoa(Pn)
      });

    let formPdfData_base64 = "data:application/pdf;base64," + formPdfData;

    console.log("base 64 ", formPdfData_base64);
    fetchedFormData = await fetch(formPdfData_base64);
    formDataArrayBuffer = await fetchedFormData.arrayBuffer();

    ir = await PDFDocument.load(formDataArrayBuffer);
    let pdfDoc2 = await PDFDocument.create();

    (await pdfDoc2.copyPages(ir, ir.getPageIndices())).forEach(Pn => pdfDoc2.addPage(Pn)), (await pdfDoc2.copyPages(mergedPdfDoc, mergedPdfDoc.getPageIndices())).forEach(Pn => pdfDoc2.addPage(Pn)), (await pdfDoc2.copyPages(pdfDoc, pdfDoc.getPageIndices())).forEach(Pn => pdfDoc2.addPage(Pn));

    let allMergedPDF = await pdfDoc2.save(),
      blob_AllMergedPDF = new Blob([allMergedPDF], { type: "application/pdf" }),
      finelPdf = URL.createObjectURL(blob_AllMergedPDF);

    let a = document.createElement("a");
    a.href = finelPdf;
    a.download = `${this.basicInfo.PRIMARY_APPLICANT_FIRST_NAME} ${this.basicInfo.PRIMARY_APPLICANT_MIDDLE_NAME} ${this.basicInfo.PRIMARY_APPLICANT_LAST_NAME} (${this.account_type[this.depositInfo.ACCOUNT_TYPE]}) (${this.basicInfo.ID})`;
    document.body.appendChild(a);;
    a.click();

    this.pdfButtonLoading.emit(!1)


  }

  OVD_1: any = '';
  OVD_2: any = '';
  OVD_3: any = '';
  OVD_4: any = '';

  OVD_DOCS = [
    { ID: 1, NAME: 'Aadhaar', SEQ: 1, KEY: 'AADHAAR_NUMBER' },
    { ID: 2, NAME: 'Driving License', SEQ: 2, KEY: 'DRIVING_LICENSE_NO' },
    { ID: 3, NAME: 'Voter ID', SEQ: 3, KEY: 'VOTER_ID' },
    { ID: 4, NAME: 'Passport', SEQ: 4, KEY: 'PASSPORT' },
  ]

  getOVD() {
    let sorted_OVD_arr = this.sortObjectArray(this.OVD_DOCS, 'SEQ')
    for (let applicant of this.ApplicantPersonal) {
      for (let doc of sorted_OVD_arr) {
        if (applicant[doc.KEY as keyof PersonalInfo]) {
          applicant['OVD_DOC'] = doc.NAME;
          applicant['OVD_DOC_NO'] = String(applicant[doc.KEY as keyof PersonalInfo]);
          break;
        }
      }
    }

    console.log("applicant personal", this.ApplicantPersonal);
  }

  sortObjectArray(src_array: any, sort_key: string) {
    let source = src_array;
    source.sort(function (a: any, b: any) {
      a[sort_key] - b[sort_key];
    })
    console.log("source array", source);
    return source;
  }



  getMasterLabel(masterIndex: number, value: any): string {
    const master = this.MASTERS[masterIndex];
    if (!master?.data?.length) return '';

    const res = master.data.find((m: any) =>
      m[master.valueField] == value
    );
    return res ? res[master.lableField] : '';
  }

  getSpanForApplicant(totalSpan: number, count: number, type: 'label' | 'value'): number {
    if (!count || count <= 0) count = 1;
    if (count === 1) {
      return type === 'label' ? 3 : (totalSpan - 3);
    }
    const perApplicantSpan = Math.floor(totalSpan / count);
    if (type === 'label') {
      return Math.max(1, Math.floor(perApplicantSpan * 0.35));
    } else {
      return perApplicantSpan - Math.max(1, Math.floor(perApplicantSpan * 0.35));
    }
  }

  getEqualSpan(totalSpan: number, count: number): number {
    if (!count || count <= 0) return totalSpan;
    return Math.floor(totalSpan / count);
  }

  getMathMin(a: number, b: number): number {
    return Math.min(a, b);
  }

  hasVernacular(): boolean {
    return this.ApplicantPersonal && this.ApplicantPersonal.some((a: any) => a.IS_VERNACULAR);
  }

  hasDobMismatch(): boolean {
    return this.ApplicantPersonal && this.ApplicantPersonal.some((a: any) => a.IS_DOB_MISMATCH);
  }
}
