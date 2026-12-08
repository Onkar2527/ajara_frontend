import { Component, OnInit, ViewChild, TemplateRef, Input } from '@angular/core';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { PersonalInfo } from 'src/app/models/personal-info';
import { ApiService } from 'src/app/service/api.service';
import { ApplicantTabsComponent } from '../applicant/applicant-tabs/applicant-tabs.component';
import { NzDrawerRef, NzDrawerService } from 'ng-zorro-antd/drawer';
import { BasicInfo } from 'src/app/models/basicInfo';
import { ageFromDob } from 'src/app/models/dob';

@Component({
  selector: 'app-applicant-details',
  templateUrl: './applicant-details.component.html',
  styleUrls: ['./applicant-details.component.css']
})
export class ApplicantDetailsComponent implements OnInit {

  @ViewChild(ApplicantTabsComponent) tabComp!: ApplicantTabsComponent;

  @ViewChild('applicantTamplate', { static: false }) applicantTamplate?: TemplateRef<{
    $implicit: {};
    drawerRef: NzDrawerRef<any>;
  }>;

  @ViewChild('footertpl', { static: false }) applicantFooterTemplate?: TemplateRef<{}>;

  @ViewChild('noActionTamplate', { static: false }) noActionFooter?: TemplateRef<{}>;

  @Input() dataList: any[] = [];


  APPLICANT_ID?: number;
  ApplicantData: PersonalInfo[] = new Array<PersonalInfo>;
  drawerReferance: any
  saveButtonLoading: boolean = false;
  saveButtonTitle: string = 'Save and Next';
  DrawerVisible: boolean = false;
  personalInfo: PersonalInfo = new PersonalInfo();

  basicInfo: BasicInfo = new BasicInfo();

  constructor(private api: ApiService, private message: NzNotificationService, private drawerService: NzDrawerService) { }

  ngOnInit(): void {

  }

  // Basic details is the only source for "is minor": an applicant is minor when the DOB saved there gives an age under 18.
  // The switch on this screen is read-only and only shows that result.
  syncMinorFromBasicDetails(data: PersonalInfo) {
    if (!data || !data.APPLICANT_ID) return;
    this.api.getBasic(data.APPLICANT_ID).subscribe({
      next: (res) => {
        if (res['code'] != 200 || !res['data'] || res['data'].length === 0) return;
        const applicants: any[] = Array.isArray(res['data'][0].applicants) ? res['data'][0].applicants : [];
        const holder = applicants.find((a, idx) => Number(a.APPLICANT_NO ?? idx + 1) == Number(data.APPLICANT_NO));
        const age = ageFromDob(holder?.DOB);
        this.personalInfo.IS_MINOR = age !== null && age < 18;
      },
    });
  }

  convertToNumber() {
    const addrKeys = [
      'CURRENT_AREA', 'PERMANENT_AREA', 'CURRENT_CITY', 'PERMANENT_CITY',
      'CURRENT_TALUKA', 'PERMANENT_TALUKA', 'CURRENT_DISTRICT', 'PERMANENT_DISTRICT',
      'CURRENT_STATE', 'PERMANENT_STATE',
      'OFFICE_AREA', 'OFFICE_CITY', 'OFFICE_TALUKA', 'OFFICE_DISTRICT', 'OFFICE_STATE'
    ];
    for (const key of addrKeys) {
      const val = (this.personalInfo as any)[key];
      const num = Number(val);
      (this.personalInfo as any)[key] = (val !== undefined && val !== null && val !== '' && !isNaN(num) && num > 0) ? num : null;
    }
  }


  edit(data: PersonalInfo) {
    this.personalInfo = data;

    this.convertToNumber();
    this.syncMinorFromBasicDetails(data);

    let ROLE_ID = Number(sessionStorage.getItem('ROLE_ID'));


    let title;

    let footer;

    if (ROLE_ID == 1 && this.basicInfo.TRACK_ID == 1) {
      footer = this.applicantFooterTemplate;
      title = "Fill Applicant All Info";
    }
    else {
      footer = this.noActionFooter;
      title = "See All the Info";
    }

    const drawerRef = this.drawerService.create({
      nzTitle: title,
      nzFooter: footer,
      nzContent: this.applicantTamplate,
      nzWidth: window.innerWidth
    });

    this.drawerReferance = drawerRef;

    drawerRef.afterOpen.subscribe(() => {
      console.log('Drawer(Template) open');
    });

    drawerRef.afterClose.subscribe(() => {
      console.log('Drawer(Template) close');
      this.showPreviousButton = false;
      this.getAllApplicant();
    });

  }

  save() {
    this.saveButtonLoading = true;
    if (this.tabComp.selectedTab == 0) {
      let personal = this.tabComp.personalComp.save();
      personal.subscribe({
        next: (res) => {
          if (res.code == 200) {

            this.tabComp.financialComp.getApplicantFinacial();
            this.tabComp.selectedTab = 1;
            this.tabComp.disabledTabs[0].disabled = true;
            this.tabComp.disabledTabs[1].disabled = false;
            this.showPreviousButton = true
            this.saveButtonLoading = false;
          }
        }, error: () => {
          this.saveButtonLoading = false;
        },
        complete: () => {
          this.saveButtonLoading = false;
        }
      })
    }

    else if (this.tabComp.selectedTab == 1) {

      let financial = this.tabComp.financialComp.save();
      financial.subscribe({
        next: (res) => {
          if (res.code == 200) {
            this.tabComp.propertyComp.getApplicantProperty();
            this.tabComp.selectedTab = 2;
            this.tabComp.disabledTabs[1].disabled = true;
            this.tabComp.disabledTabs[2].disabled = false;
            this.saveButtonTitle = 'Save and Next';

            this.saveButtonLoading = false;
          }
        }, error: () => {
          this.saveButtonLoading = false;
        },
        complete: () => {
          this.saveButtonLoading = false;
        }
      })


    }
    else if (this.tabComp.selectedTab == 2) {

      let property = this.tabComp.propertyComp.save();
      property.subscribe({
        next: (res) => {
          if (res.code == 200) {
            // this.tabComp.loanInfoComp.getApplicantLoanInfo();
            // this.tabComp.selectedTab = 3;
            this.saveButtonTitle = 'Save and Next';
            this.tabComp.disabledTabs[2].disabled = true;
            // this.tabComp.disabledTabs[3].disabled = false;
            this.drawerReferance.close();
            this.saveButtonLoading = false;

          }
        }, error: () => {
          this.saveButtonLoading = false;
        },
        complete: () => {
          this.saveButtonLoading = false;
        }
      })


    }
    // else if (this.tabComp.selectedTab == 3) {
    //   let loanInfo = this.tabComp.loanInfoComp.save();
    //   loanInfo.subscribe({
    //     next: (res) => {
    //       if (res.code == 200) {
    //         this.tabComp.otherBankAccountComp.getApplicantOtherBankAccount();

    //         this.saveButtonTitle = 'Save and Close'
    //         this.tabComp.selectedTab = 4;
    //         this.tabComp.disabledTabs[3].disabled = true;
    //         this.tabComp.disabledTabs[4].disabled = false;
    //         this.saveButtonLoading = false;

    //       }
    //     }, error: () => {
    //       this.saveButtonLoading = false;
    //     },
    //     complete: () => {
    //       this.saveButtonLoading = false;
    //     }
    //   })

    // }
    // else if (this.tabComp.selectedTab == 4) {

    //   let otherBank = this.tabComp.otherBankAccountComp.save();
    //   otherBank.subscribe({
    //     next: (res) => {
    //       if (res.code == 200) {
    //         this.saveButtonTitle = 'Save and Next';
    //         this.saveButtonLoading = false;
    //         this.drawerReferance.close();

    //       }
    //     }, error: () => {
    //       this.saveButtonLoading = false;
    //     },
    //     complete: () => {
    //       this.saveButtonLoading = false;
    //     }
    //   })


    // }
  }

  showPreviousButton = false;

  previous() {

    // if (this.tabComp.selectedTab == 0) {

    //   this.tabComp.selectedTab = 1;
    //   this.tabComp.disabledTabs[0].disabled = true;
    //   this.tabComp.disabledTabs[1].disabled = false;

    //   this.saveButtonLoading = false;
    // }

    if (this.tabComp.selectedTab == 1) {
      this.showPreviousButton = false
      this.tabComp.selectedTab = 0;

      this.tabComp.disabledTabs[1].disabled = true;
      this.tabComp.disabledTabs[0].disabled = false;


    }

    else if (this.tabComp.selectedTab == 2) {
      this.tabComp.selectedTab = 1;

      this.tabComp.disabledTabs[2].disabled = true;
      this.tabComp.disabledTabs[1].disabled = false;

      this.saveButtonLoading = false;
    }

    // else if (this.tabComp.selectedTab == 3) {

    //   this.tabComp.selectedTab = 2;
    //   this.tabComp.disabledTabs[3].disabled = true;
    //   this.tabComp.disabledTabs[2].disabled = false;
    // }

    // else if (this.tabComp.selectedTab == 4) {
    //   this.saveButtonTitle = 'Save and Next';
    //   this.tabComp.selectedTab = 3;
    //   this.tabComp.disabledTabs[4].disabled = true;
    //   this.tabComp.disabledTabs[3].disabled = false;
    // }

  }

  getAllApplicant() {
    this.api.getAllAplicant(this.APPLICANT_ID).subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          const rows: PersonalInfo[] = Array.isArray(res['data']) ? res['data'] : [];
          const maxApplicants = Number(this.basicInfo?.NO_OF_APPLICANT || 0);
          this.ApplicantData = (maxApplicants > 0
            ? rows.filter((r: any) => !r.APPLICANT_NO || Number(r.APPLICANT_NO) <= maxApplicants)
            : rows
          ).sort((a: any, b: any) => Number(a.APPLICANT_NO || 0) - Number(b.APPLICANT_NO || 0));
        }
      }
    })
  }

  next() {
    this.saveButtonLoading = true;
    if (this.tabComp.selectedTab == 0) {
      this.tabComp.financialComp.getApplicantFinacial();
      this.tabComp.selectedTab = 1;
      this.tabComp.disabledTabs[0].disabled = true;
      this.tabComp.disabledTabs[1].disabled = false;
      this.showPreviousButton = true
      this.saveButtonLoading = false;
    }

    else if (this.tabComp.selectedTab == 1) {

      this.tabComp.propertyComp.getApplicantProperty();
      this.tabComp.selectedTab = 2;
      this.tabComp.disabledTabs[1].disabled = true;
      this.tabComp.disabledTabs[2].disabled = false;
      this.saveButtonTitle = 'Save and Next';

      this.saveButtonLoading = false;

    }

    else if (this.tabComp.selectedTab == 2) {
      this.saveButtonTitle = 'Save and Next';
      this.tabComp.disabledTabs[2].disabled = true;
      this.drawerReferance.close();
      this.saveButtonLoading = false;
    }

  }

}
