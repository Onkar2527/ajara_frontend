import { ChangeDetectorRef, Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { NzDrawerRef, NzDrawerService } from 'ng-zorro-antd/drawer';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { AddAccountComponent } from '../add-account/add-account/add-account.component';
import { FormComponent } from '../add-account/form/form.component';
import { PersonalComponent } from '../add-account/personal/personal.component';
import { BasicInfo } from '../models/basicInfo';
import { ApiService } from '../service/api.service';
import { ExtraInfo } from '../models/extra-info';
import { Documents } from '../models/documents';
import { SessionUserDetails } from '../common_modules/session_storage/SessionUserDetails';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { EditStatusComponent } from '../admin-panel/proposal-master/edit-status/edit-status.component';
import { TermDeposite } from '../models/term-deposite';
import * as XLSX from 'xlsx';

@Component({
  selector: 'app-proposal',
  templateUrl: './proposal.component.html',
  styleUrls: ['./proposal.component.css']
})
export class ProposalComponent implements OnInit {

  @ViewChild(AddAccountComponent) addAccountComp!: AddAccountComponent;
  @ViewChild(PersonalComponent) basicComp !: PersonalComponent;
  @ViewChild(FormComponent) formComp !: FormComponent;

  @ViewChild('drawerTemplate', { static: false }) drawerTemplate?: TemplateRef<{
    $implicit: {};
    drawerRef: NzDrawerRef<any>;
  }>;

  @ViewChild('addAccountDrawerTemp', { static: false }) addAccountDrawerTemp?: TemplateRef<{
    $implicit: {};
    drawerRef: NzDrawerRef<any>;
  }>;

  @ViewChild('formDrawerTemp', { static: false }) formDrawerTemp?: TemplateRef<{
    $implicit: {};
    drawerRef: NzDrawerRef<any>;
  }>;

  @ViewChild('docDrawerTemp', { static: false }) docDrawerTemp?: TemplateRef<{
    $implicit: {};
    drawerRef: NzDrawerRef<any>;
  }>;

  @ViewChild('footerTpl', { static: false }) basicFooterTemplate?: TemplateRef<{}>;
  @ViewChild('footerTpl2', { static: false }) TabFooterTemplate?: TemplateRef<{}>;
  @ViewChild('footerTpl3', { static: false }) FormFooterTemplate?: TemplateRef<{}>;
  @ViewChild('footerTpl4', { static: false }) DocFooterTemplate?: TemplateRef<{}>;
  @ViewChild('noActionTpl', { static: false }) noActionFooter?: TemplateRef<{}>;


  @ViewChild('TabFooterTplChecker', { static: false }) TabFooterTplChecker?: TemplateRef<{}>;

  @ViewChild('tabHeaderTamplete', { static: false }) TabHeaderTemplate?: TemplateRef<{}>;

  @ViewChild('tabHeaderVerifierTamplete', { static: false }) tabHeaderVerifierTamplete?: TemplateRef<{}>;

  @ViewChild('tabHeaderMakerTamplete', { static: false }) tabHeaderMakerTamplete?: TemplateRef<{}>;

  @ViewChild('TabFooterTplVerifier', { static: false }) TabFooterTplVerifier?: TemplateRef<{}>;

  constructor(private api: ApiService, private message: NzNotificationService, private drawerService: NzDrawerService, private modal: NzModalService, private cdr: ChangeDetectorRef) { }

  ROLE_ID!: number;

  popover_visible: boolean = false;

  BRANCH_LIST: any = [];

  cpcFilter: CpcFilter = new CpcFilter()
  dateRange: Date[] = [];

  ngOnInit(): void {
    this.getDrafts();
    this.getUser();
  }
  Tabs: ExtraInfo[] = []
  userDetails: any;

  STATUS_LIST: any = []

  depositeInfo: TermDeposite[] = []

  accountCreateButtonLoading = false;

  accountCreationEvent(status: boolean) {
    this.accountCreateButtonLoading = status;
  }

  getDepositeInfo() {
    this.depositeInfo = []
    for (let proposal of this.DraftsData) {
      this.api.getDeposite(proposal.ID).subscribe({
        next: (res) => {
          if (res['code'] == 200 && res['data'].length > 0) {
            this.depositeInfo.push(res['data'][0]);
          }
        }
      })
    }
  }

  applicantPersonalDetails: any[] = [];

  getApplicantPersonalDetails() {
    this.applicantPersonalDetails = [];
    for (let proposal of this.DraftsData) {
      if (proposal.ID) {
        this.api.getAllAplicant(proposal.ID).subscribe({
          next: (res) => {
            if (res['code'] == 200 && res['data'] && res['data'].length > 0) {
              const primaryApplicant = res['data'].find((a: any) => a.APPLICANT_NO == 1) || res['data'][0];
              if (primaryApplicant) {
                if (primaryApplicant.EMAIL_ID) {
                  proposal.EMAIL_ID = primaryApplicant.EMAIL_ID;
                }
                const mob = primaryApplicant.MOBILE_NUMBER || primaryApplicant.MOBILE || primaryApplicant.MOBILE_NO;
                if (!proposal.MOBILE_1 && mob) {
                  proposal.MOBILE_1 = mob;
                }
                this.applicantPersonalDetails.push({
                  APPLICANT_ID: proposal.ID,
                  EMAIL_ID: primaryApplicant.EMAIL_ID,
                  MOBILE_NUMBER: mob
                });
                this.cdr.markForCheck();
              }
            }
          }
        });
      }
    }
  }

  getApplicantMobile(proposal: any): string {
    if (!proposal) return '';
    if (proposal.MOBILE_1) return String(proposal.MOBILE_1);
    if (proposal.MOBILE_NO_1) return String(proposal.MOBILE_NO_1);
    if (proposal.MOBILE_NO) return String(proposal.MOBILE_NO);
    if (proposal.MOBILE_NUMBER) return String(proposal.MOBILE_NUMBER);
    if (proposal.MOBILE) return String(proposal.MOBILE);
    if (proposal.APPLICANTS_DATA) {
      try {
        const apps = typeof proposal.APPLICANTS_DATA === 'string' ? JSON.parse(proposal.APPLICANTS_DATA) : proposal.APPLICANTS_DATA;
        if (Array.isArray(apps) && apps.length > 0) {
          const app1 = apps[0];
          const m = app1.MOBILE || app1.MOBILE_NO || app1.MOBILE_NUMBER || app1.MOBILENO || app1.CONTACT_NO;
          if (m) return String(m);
        }
      } catch (e) { }
    }
    const detail = this.applicantPersonalDetails.find(d => d.APPLICANT_ID == proposal.ID);
    if (detail && detail.MOBILE_NUMBER) return String(detail.MOBILE_NUMBER);
    return '';
  }

  getApplicantEmail(proposal: any): string {
    if (!proposal) return '';
    if (proposal.EMAIL_ID) return String(proposal.EMAIL_ID);
    if (proposal.EMAIL) return String(proposal.EMAIL);
    if (proposal.APPLICANTS_DATA) {
      try {
        const apps = typeof proposal.APPLICANTS_DATA === 'string' ? JSON.parse(proposal.APPLICANTS_DATA) : proposal.APPLICANTS_DATA;
        if (Array.isArray(apps) && apps.length > 0) {
          const app1 = apps[0];
          const e = app1.EMAIL_ID || app1.EMAIL;
          if (e) return String(e);
        }
      } catch (e) { }
    }
    const detail = this.applicantPersonalDetails.find(d => d.APPLICANT_ID == proposal.ID);
    return detail ? String(detail.EMAIL_ID || '') : '';
  }

  getAccountType(id: 'A'
    | 'B'
    | 'C'
    | 'D'
    | 'E'
    | 'F'
    | 'G'
    | 'H') {
    let account_types = {
      'A': 'Saving',
      'B': 'Janata Deposite',
      'C': 'Current Account',
      'D': 'Fixed Deposit',
      'E': 'Fixed Deposit (Reinvestment)',
      'F': 'Recurring Deposit',
      'G': 'Pigmy Deposit',
      'H': 'Other'
    }

    return account_types[id];
  }

  getTabs(applicant_id: number, track_id?: number) {
    this.api.getTabs(applicant_id, sessionStorage.getItem('ROLE_ID'), track_id).subscribe({
      next: (res) => {
        if (res['code'] && res['data']) {
          this.Tabs = res['data'];
          console.log("tabs = ", this.Tabs);
        }
      }
    })
  }



  getUser() {
    this.ROLE_ID = Number(sessionStorage.getItem('ROLE_ID'));
    this.userDetails = SessionUserDetails.getSessionStorage();
  }


  drawerReferance: any

  TableLoading = false;

  DraftsData: any = []

  drawerDraftData: BasicInfo = new BasicInfo;

  pageIndex = 1;
  pageSize = 10;
  dataCount!: number;

  header: any;
  footer: any;
  title: string = '';


  openTabsDrawer(data: BasicInfo) {

    this.getTabs(data.ID, data.TRACK_ID);

    this.APPLICANT_ID = data.ID;

    console.log("APPLICANT_ID", this.APPLICANT_ID);

    let role_id = Number(sessionStorage.getItem('ROLE_ID'))

    this.title = this.getStatusName(data.TRACK_ID);

    if (role_id == 1 && data.TRACK_ID == 1) {
      this.header = this.tabHeaderMakerTamplete;
      this.footer = this.TabFooterTemplate;
    }

    else if (role_id == 1 && data.TRACK_ID != 1) {
      this.footer = this.noActionFooter;
    }

    else if (role_id == 2 && data.TRACK_ID != 2) {
      this.footer = this.noActionFooter;
    }

    else if (role_id == 3 && data.TRACK_ID != 3) {
      this.footer = this.noActionFooter;
    }

    else if (role_id == 2 && data.TRACK_ID == 2) {
      this.header = this.TabHeaderTemplate;
      this.footer = this.TabFooterTplChecker;
    }

    else if (role_id == 3 && data.TRACK_ID == 3) {
      this.header = this.tabHeaderVerifierTamplete;
      this.footer = this.TabFooterTplVerifier;
      this.title = 'Verify All Information';
    }

    else {
      this.footer = this.noActionFooter;
    }




    this.drawerDraftData = data;
    this.basicInfo = data;

    // const drawerRef = this.drawerService.create({
    //   nzTitle: this.title,
    //   nzFooter: this.footer,
    //   nzContent: this.addAccountDrawerTemp,
    //   nzExtra: this.header,
    //   nzWidth: 1095,

    // });

    this.openDrawer(this.title, this.footer, this.addAccountDrawerTemp, this.tabClose, this.header)


    // this.drawerReferance = drawerRef;

    // drawerRef.afterOpen.subscribe(() => {
    //   console.log('Drawer(Template) open');
    // });

    // drawerRef.afterClose.subscribe(() => {
    //   console.log('Drawer(Template) close');

    // });
  }

  tabClose() {
    this.selectedIndex = 0;
    this.getDrafts();
  }


  changeTabStatus(event: any) {
    console.log('sendToRefillSwitchStatus', this.Tabs[this.selectedIndex].SEND_TO_REFILL);
  }

  loadSaveButton: boolean = false;

  sendTorefill(user: string) {
    let remark = ''
    if (user == 'C') {
      remark = this.Tabs[this.selectedIndex].CHECKER_REMARK;
    }
    if (user == 'V') {
      remark = this.Tabs[this.selectedIndex].VERIFIER_REMARK;
    }
    this.addAccountComp.sendToRefill(this.selectedIndex, remark, user);
  }

  Accept(user: string) {
    this.addAccountComp.Accept(this.selectedIndex, user);
  }

  completeChecker() {
    this.validateDocs('C');
  }

  completeVerifier() {
    this.validateDocs('V');
  }

  openBasicDrawer() {
    // const drawerRef = this.drawerService.create({
    //   nzTitle: ,
    //   nzFooter: ,
    //   nzContent: ,
    //   nzWidth: 1095
    // });

    this.openDrawer("New Account", this.basicFooterTemplate, this.drawerTemplate, this.getDrafts)



    // drawerRef.afterOpen.subscribe(() => {
    //   console.log('Drawer(Template) open');
    // });

    // drawerRef.afterClose.subscribe(() => {
    //   console.log('Drawer(Template) close');
    //   this.getDrafts();
    // });

  }

  validateApplicant1Info(basicInfo: any): boolean {
    if (!basicInfo) return false;
    const isOld = basicInfo.IS_OLD_CUSTOMER_1;
    if (!isOld) {
      const firstName = basicInfo.PRIMARY_APPLICANT_FIRST_NAME;
      const middleName = basicInfo.PRIMARY_APPLICANT_MIDDLE_NAME;
      const lastName = basicInfo.PRIMARY_APPLICANT_LAST_NAME;

      if (!firstName || !String(firstName).trim()) {
        this.message.error('Primary Applicant First Name is mandatory.', '');
        return false;
      }
      if (!middleName || !String(middleName).trim()) {
        this.message.error('Primary Applicant Middle Name is mandatory.', '');
        return false;
      }
      if (!lastName || !String(lastName).trim()) {
        this.message.error('Primary Applicant Last Name is mandatory.', '');
        return false;
      }
    }
    return true;
  }

  isFrozenCustomerBlocked(): boolean {
    return Boolean(this.basicComp?.hasFrozenCustomer());
  }

  createProposal() {
    this.loadSaveButton = true;
    try {
      if (this.isFrozenCustomerBlocked()) {
        this.message.error('No, this customer is frozen. Account cannot be opened.', '');
        this.loadSaveButton = false;
        return;
      }
      if (this.basicComp) {
        const info = this.basicComp.basicInfo;
        if (!this.validateApplicant1Info(info)) {
          if (this.basicComp.applicantComps) {
            this.basicComp.applicantComps.forEach(c => c.markAllAsTouched());
          }
          this.loadSaveButton = false;
          return;
        }
      }
      let basic = this.basicComp.save();
      basic.subscribe({
        next: (res) => {
          if (res.code == 200) {
            this.loadSaveButton = false;
            this.drawerReferance.close();
          }
          else {
            this.loadSaveButton = false;
          }
        }, error: () => {
          this.loadSaveButton = false;
        },
        complete: () => {
          this.loadSaveButton = false;
        }
      });
    } catch (err) {
      console.error(err);
      this.loadSaveButton = false;
    }
  }

  getDrafts() {
    this.TableLoading = true;
    // let User_id = sessionStorage.getItem('lk0oh6fdb4567');
    console.log("In Draft Function");

    let user_data = SessionUserDetails.getSessionStorage();

    if (this.dateRange.length > 0) {
      this.cpcFilter.START_DATE = this.dateRange[0].toISOString().split('T')[0];
      this.cpcFilter.END_DATE = this.dateRange[1].toISOString().split('T')[0];
    } else {
      this.cpcFilter.START_DATE = '';
      this.cpcFilter.END_DATE = '';
    }

    this.api.getDraft(this.pageSize, this.pageIndex, user_data, this.cpcFilter).subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          console.log("res['data']", res['data'])
          this.DraftsData = res['data'];
          this.getDepositeInfo()
          this.getApplicantPersonalDetails()
          this.dataCount = res['count'];
          console.log("res['data']", res['data'])
          this.TableLoading = false;
          console.log("this.TableLoading", this.TableLoading)
          this.getStatusList();
          this.getBranchList();
        }
        else {
          this.TableLoading = false;
        }
      },
      error: (err) => {
        this.TableLoading = false;
      },
      complete: () => {
        this.TableLoading = false;
      }
    })
  }

  getStatusList() {
    this.api.getStatusList().subscribe({
      next: (res) => {
        if (res['code'] == 200 && res['data'].length > 0) {
          this.STATUS_LIST = res['data'];
        }
      }
    })
  }

  getStatusName(track_id?: number) {
    if (!track_id)
      return ''

    let our_status = this.STATUS_LIST.filter((value: any) => {
      return value.ID == track_id
    });

    if (our_status.length > 0) {
      return our_status[0].NAME ? our_status[0].NAME : ''
    }
    else {
      return '';
    }


  }

  getBranchList() {
    this.api.getAllBranch().subscribe({
      next: (res) => {
        if (res['code'] == 200 && res['data'].length > 0) {
          this.BRANCH_LIST = res['data'];
        }
      }
    })
  }

  getBranchName(branch_id?: number) {
    if (!branch_id)
      return ''

    let our_branch = this.BRANCH_LIST.filter((value: any) => {
      return value.ID == branch_id
    });

    if (our_branch.length > 0) {
      return our_branch[0].BRANCH_NAME ? our_branch[0].BRANCH_NAME : ''
    }
    else {
      return '';
    }


  }

  selectedIndex = 0;
  verifyButtonTitle = ''
  changeIndex(event: any) {
    console.log(event);
    this.selectedIndex = event;
    if (this.selectedIndex >= 5) {
      this.header = '';


      let send_to_refill = false

      for (let tab of this.Tabs) {
        if (tab.SEND_TO_REFILL) {
          send_to_refill = true;
          break;
        }
      }

      if (send_to_refill) {
        this.verifyButtonTitle = 'Send to refill'
      }
      else {
        this.verifyButtonTitle = 'Send to next Stage'
      }

    }
  }

  closeDrawer() {
    this.drawerReferance.close();
  }

  previous() {
    this.addAccountComp.previous();
    this.selectedIndex = this.addAccountComp.selectedIndex;
  }

  mendetoryDocs = [
    "Applicant ID Proof",
    "Applicant Address Proof",
    "Applicant Photo",
    "Signature"
  ]

  isFirstApplicantMinor(): boolean {
    const data = this.drawerDraftData || this.basicInfo;

    if (this.addAccountComp?.personalComp) {
      if (this.addAccountComp.personalComp.isMinor) return true;
      const pInfo = this.addAccountComp.personalComp.basicInfo;
      if (pInfo) {
        const pMinor: any = (pInfo as any)['IS_MINOR'];
        if (pMinor === true || pMinor === 1 || pMinor === '1' || pMinor === 'true') {
          return true;
        }
        const age = Number(pInfo['AGE_1']);
        if (age > 0 && age < 18) return true;
      }
    }

    if (data) {
      const dataMinor: any = (data as any)['IS_MINOR'];
      if (dataMinor === true || dataMinor === 1 || dataMinor === '1' || dataMinor === 'true') {
        return true;
      }
      const age1 = Number(data['AGE_1']);
      if (age1 > 0 && age1 < 18) {
        return true;
      }
      if (data['APPLICANTS_DATA']) {
        try {
          const rawApps = data['APPLICANTS_DATA'];
          const apps = typeof rawApps === 'string' ? JSON.parse(rawApps) : rawApps;
          if (Array.isArray(apps) && apps.length > 0) {
            const firstApp = apps[0];
            const appMinor = firstApp['IS_MINOR'];
            const appAge = Number(firstApp['AGE']);
            if (appMinor === true || appMinor === 1 || appMinor === '1' || appMinor === 'true' || (appAge > 0 && appAge < 18)) {
              return true;
            }
          }
        } catch (e) { }
      }
    }

    return false;
  }

  getTotalApplicants(): number {
    const liveCount = Number(this.addAccountComp?.personalComp?.basicInfo?.NO_OF_APPLICANT);
    if (liveCount > 0) return liveCount;
    return Number(this.drawerDraftData?.NO_OF_APPLICANT || this.basicInfo?.NO_OF_APPLICANT || 1);
  }

  private isSignatureRequiredForApplicant(appNo: number, isFirstMinor: boolean): boolean {
    if (isFirstMinor) {
      return appNo !== 1;
    }
    return appNo === 1;
  }

  async saveANext() {
    this.loadSaveButton = true;
    try {
      if (this.selectedIndex == 0) {
        const personal = this.addAccountComp?.personalComp;
        if (personal) {
          const info = personal.basicInfo || this.drawerDraftData || this.basicInfo;
          if (!this.validateApplicant1Info(info)) {
            if (personal.applicantComps) {
              personal.applicantComps.forEach(c => c.markAllAsTouched());
            }
            this.loadSaveButton = false;
            return;
          }
        }
      }
      if (this.selectedIndex != 5) {
        await this.addAccountComp.saveANext();
      }
      else {
        const totalApplicants = this.getTotalApplicants();
        const isFirstMinor = this.isFirstApplicantMinor();
        const isJointAccount = !isFirstMinor && totalApplicants > 1;
        const requiredDocCount = isFirstMinor
          ? (totalApplicants * 4) - 1
          : isJointAccount
            ? (totalApplicants * 3) + 1
            : (totalApplicants * 4);
        const missingDocMsg = isFirstMinor
          ? 'Please Upload ID Proof, Address Proof, and Photo for minor applicant, and all required documents for other applicants.'
          : isJointAccount
            ? 'Please Upload ID Proof, Address Proof, Photo, and Sign for primary applicant, and ID Proof, Address Proof, and Photo for joint applicants.'
            : 'Please Upload ID Proof, Address Proof, Photo, and Sign for all applicants.';

        await new Promise<void>((resolve, reject) => {
          this.api.getDocument(this.APPLICANT_ID, null).subscribe({
            next: async (res) => {
              try {
                if (res['code'] == 200) {
                  if (res['data'].length >= requiredDocCount && this.velidateDocument(res['data'])) {
                    await this.addAccountComp.saveANext();
                  } else {
                    this.message.error(missingDocMsg, '');
                  }
                }
                else {
                  this.message.error("Something Went Wrong!", "")
                }
                resolve();
              } catch (e) {
                reject(e);
              }
            },
            error: (err) => {
              this.message.error("Something Went Wrong!", "")
              reject(err);
            }
          })
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      this.loadSaveButton = false;
    }
  }

  velidateDocument(docArray: Documents[]) {
    const totalApplicants = this.getTotalApplicants();
    const isFirstMinor = this.isFirstApplicantMinor();

    for (let appNo = 1; appNo <= totalApplicants; appNo++) {
      const appDocs = docArray.filter(doc => doc.APPLICANT_NO == appNo);

      let hasId = false;
      let hasAddress = false;
      let hasPhoto = false;
      let hasSign = false;

      for (let doc of appDocs) {
        if (doc.IMAGE_DATA) {
          const docName = String(doc.DOCUMENT_NAME || '').trim().toLowerCase();
          if (docName === 'applicant id proof') hasId = true;
          if (docName === 'applicant address proof') hasAddress = true;
          if (docName === 'applicant photo') hasPhoto = true;
          if (docName === 'signature' || docName === 'sign' || docName === 'applicant signature') hasSign = true;
        }
      }

      const isSignRequired = this.isSignatureRequiredForApplicant(appNo, isFirstMinor);

      if (!hasId || !hasAddress || !hasPhoto || (isSignRequired && !hasSign)) {
        return false;
      }
    }

    return true;
  }

  APPLICANT_ID!: number;

  openFormDrawer(data: BasicInfo) {

    this.APPLICANT_ID = data.ID;
    console.log("APPLICANT_ID", this.APPLICANT_ID);

    // const drawerRef = this.drawerService.create({
    //   nzTitle: "Form",
    //   nzFooter: this.FormFooterTemplate,
    //   nzContent: this.formDrawerTemp,
    //   nzWidth: 1095
    // });

    this.openDrawer("Form", this.FormFooterTemplate, this.formDrawerTemp, this.getDrafts)

    // this.drawerReferance = drawerRef;

    // drawerRef.afterOpen.subscribe(() => {
    //   console.log('Drawer(Template) open');
    // });

    // drawerRef.afterClose.subscribe(() => {
    //   console.log('Drawer(Template) close');
    //   this.getDrafts();
    // });

  }

  loadPdfButton: boolean = false;

  downloadPDF() {
    this.loadPdfButton = true;
    this.formComp.save();
  }

  pdfLoading(event: boolean) {
    this.loadPdfButton = event;
  }

  basicInfo: BasicInfo = new BasicInfo();
  openUploadDrawer(data: BasicInfo) {
    this.APPLICANT_ID = data.ID;
    this.basicInfo = data;
    this.drawerDraftData = data;
    // const drawerRef = this.drawerService.create({
    //   nzTitle: "Document",
    //   nzFooter: this.DocFooterTemplate,
    //   nzContent: this.docDrawerTemp,
    //   nzWidth: 1095
    // });

    this.openDrawer("Document", this.DocFooterTemplate, this.docDrawerTemp, this.getDrafts)

    // this.drawerReferance = drawerRef;

    // drawerRef.afterOpen.subscribe(() => {
    //   console.log('Drawer(Template) open');

    // });

    // drawerRef.afterClose.subscribe(() => {
    //   console.log('Drawer(Template) close');
    //   this.basicInfo = new BasicInfo();
    //   this.getDrafts();
    // });
  }


  saveUploadDrawer() {
    this.drawerReferance.close();
  }

  next() {

    this.addAccountComp.next()


  }

  validateDocs(type: 'C' | 'V') {
    this.accountCreateButtonLoading = true;
    this.api.getDocument(this.APPLICANT_ID, null).subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          const failureReason = this.getDocVerificationFailure(res['data'], type);
          if (type == 'C') {
            if (!failureReason) {
              this.addAccountComp.completeChecker();
            } else {
              this.accountCreateButtonLoading = false;
              this.message.error("Verify All Documents first", failureReason);
            }
          }

          if (type == 'V') {
            if (!failureReason) {
              this.addAccountComp.completeVerifier();
            } else {
              this.accountCreateButtonLoading = false;
              this.message.error("Verify All Documents first", failureReason);
            }
          }
        }
        else {
          this.accountCreateButtonLoading = false;
          this.message.error("Something Went Wrong!", "");
        }
      },
      error: (err) => {
        this.accountCreateButtonLoading = false;
        this.message.error("Something Went Wrong!", "");
      }
    });
  }

  velidateDocChacker(docArray: Documents[], role: 'C' | 'V'): boolean {
    return !this.getDocVerificationFailure(docArray, role);
  }

  private getDocVerificationFailure(docArray: Documents[], role: 'C' | 'V'): string | null {
    const totalApplicants = this.getTotalApplicants();
    const isFirstMinor = this.isFirstApplicantMinor();

    for (let appNo = 1; appNo <= totalApplicants; appNo++) {
      const appDocs = docArray.filter(doc => Number(doc.APPLICANT_NO) === appNo);
      const isSignRequired = this.isSignatureRequiredForApplicant(appNo, isFirstMinor);

      let hasId = false;
      let hasAddress = false;
      let hasPhoto = false;
      let hasSign = false;

      for (let doc of appDocs) {
        if (doc.IMAGE_DATA) {
          const docName = String(doc.DOCUMENT_NAME || '').trim().toLowerCase();
          const isApproved = role == 'C' ? Boolean(doc.IS_APPROVED_CHECKER) : Boolean(doc.IS_APPROVED_VERIFIER);

          if (docName === 'applicant id proof') {
            if (!isApproved) return `Applicant ${appNo}: Applicant ID Proof is not verified.`;
            hasId = true;
          }
          else if (docName === 'applicant address proof') {
            if (!isApproved) return `Applicant ${appNo}: Applicant Address Proof is not verified.`;
            hasAddress = true;
          }
          else if (docName === 'applicant photo') {
            if (!isApproved) return `Applicant ${appNo}: Applicant Photo is not verified.`;
            hasPhoto = true;
          }
          else if (docName === 'signature' || docName === 'sign' || docName === 'applicant signature') {
            // Joint applicants (2+ on non-minor accounts) do not require signature verification
            if (isSignRequired && !isApproved) {
              return `Applicant ${appNo}: Signature is not verified.`;
            }
            hasSign = true;
          }
          else {
            if (!isApproved) return `Applicant ${appNo}: ${doc.DOCUMENT_NAME || 'Document'} is not verified.`;
          }
        }
      }

      if (!hasId) return `Applicant ${appNo}: Applicant ID Proof is missing.`;
      if (!hasAddress) return `Applicant ${appNo}: Applicant Address Proof is missing.`;
      if (!hasPhoto) return `Applicant ${appNo}: Applicant Photo is missing.`;
      if (isSignRequired && !hasSign) return `Applicant ${appNo}: Signature is missing.`;
    }

    return null;
  }

  @ViewChild('editStatus', { static: false }) editStatus?: TemplateRef<{
    $implicit: {};
    drawerRef: NzModalRef<any>;
  }>;

  @ViewChild(EditStatusComponent) editStatusComp!: EditStatusComponent;

  editStatusFn(proposal: BasicInfo) {
    this.STATUS_LIST
    const modalRef = this.modal.create({
      nzTitle: 'Edit Status',
      nzContent: this.editStatus,
      // nzFooter: tplFooter,
      nzMaskClosable: true,
      nzClosable: true,
      nzOnOk: () => {
        this.editStatusComp.save();
      }
    });

    modalRef.afterOpen.subscribe(() => {
      this.editStatusComp.STATUS_LIST = this.STATUS_LIST;
      Object.assign(this.editStatusComp.basicInfo, proposal);
    })

    modalRef.afterClose.subscribe(() => {
      this.getDrafts();
    })

  }

  openDrawer(title: string, footer: any, content: any, close_back: any, extra?: any) {


    let width = window.innerWidth;

    const drawerRef = this.drawerService.create({
      nzTitle: title,
      nzFooter: footer,
      nzContent: content,
      nzWidth: width,
      nzExtra: extra
    });
    this.drawerReferance = drawerRef;
    drawerRef.afterClose.subscribe(() => {
      this.selectedIndex = 0;
      this.getDrafts();
    })
  }

  pick(proposal: BasicInfo) {
    proposal.VERIFIER_USER_ID = this.userDetails.USER_ID;

    this.api.updateBasic(proposal).subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          this.message.success("Proposal Picked", "");
          this.getDrafts();
        }
        else {
          this.message.error("Failed to pick proposal", "");
        }
      },
      error: () => {
        this.message.error("Failed to pick proposal", "");
      }
    })
  }

  unpick(proposal: BasicInfo) {
    proposal.VERIFIER_USER_ID = null;

    this.api.updateBasic(proposal).subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          this.message.success("Proposal re assigned", "");
          this.getDrafts();
        }
        else {
          this.message.error("Failed to re assigned proposal", "");
        }
      },
      error: () => {
        this.message.error("Failed to re assigned proposal", "");
      }
    })
  }


  applyFilter() {
    this.getDrafts();
  }

  clearFilter() {
    this.cpcFilter = new CpcFilter();
    this.dateRange = [];
    this.getDrafts();
  }


  downloadExcel() {

    let xlsx_template = [
      { key: ["", "", ""], header: "Applicant Name" },
      { key: ["ACCOUNT_NUMBER"], header: "" },
      { key: ["CUSTOMER_ID_1"], header: "" },
      { key: ["AADHAAR_NO_1"], header: "" },
      { key: ["IS_AADHAAR_DBT"], header: "" }
    ]

    let xlsx_data = []
    let data = <any>{}

    for (let proposal of this.DraftsData) {
      data = {};
      let fullName = `${proposal.PRIMARY_APPLICANT_FIRST_NAME} ${proposal.PRIMARY_APPLICANT_MIDDLE_NAME} ${proposal.PRIMARY_APPLICANT_LAST_NAME}`
      data["Applicant Name"] = fullName;
      data["Account Number"] = proposal.ACCOUNT_NUMBER;
      data["Customer ID"] = proposal.CUSTOMER_ID_1;
      data["Aadhaar Number"] = proposal.AADHAAR_NO_1;
      data["DBT (Direct Benefit Transfer) Required"] = proposal.IS_AADHAAR_DBT ? "Yes" : "No";
      data["Mobile Number"] = this.getApplicantMobile(proposal);
      data["Email ID"] = proposal.EMAIL_ID || this.getApplicantEmail(proposal);
      // for (let temp of xlsx_template) {
      //   let header = temp.header;

      //   for (let key of temp.key) {
      //     console.log("Key", key, proposal[key])
      //     if (key == 'IS_AADHAAR_DBT') {
      //       data[header] = proposal[key] == 'Y' ? 'Yes' : 'No';
      //     }
      //     if (data[header] == 'Applicant Name') {
      //       data[header] += ` ${proposal[key]}`
      //     }

      //   }

      //   // if (header == 'Branch' || header == 'Department') {
      //   //   proposal[header] = proposal[temp.key].name;
      //   // }
      //   // else {
      //   //   proposal[header] = proposal[temp.key];
      //   // }

      // }

      xlsx_data.push(data);
    }

    console.log("Data", xlsx_data);

    const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(xlsx_data);

    /* generate workbook and add the worksheet */
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    /* save to file */
    XLSX.writeFile(wb, "Applicant List.xlsx");
  }


}


class CpcFilter {
  BRANCH_ID: number = 0;
  TRACK_ID: number = 0;
  START_DATE: string = '';
  END_DATE: string = '';
  IS_AADHAAR_DBT: any = 0;
}
