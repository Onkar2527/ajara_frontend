import { Component, Input, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { WebcamImage, WebcamInitError, WebcamUtil } from 'ngx-webcam';
import { Observable, Subject } from 'rxjs';
import { ApiService } from 'src/app/service/api.service';
import { ImageData } from '../../models/image-data';
import { NzDrawerRef, NzDrawerService } from 'ng-zorro-antd/drawer';
import { Documents } from 'src/app/models/documents';
import { NzUploadFile } from 'ng-zorro-antd/upload';
import { BasicInfo } from 'src/app/models/basicInfo';
import { RemarkModel } from 'src/app/models/remark-model';

@Component({
  selector: 'app-web-cam',
  templateUrl: './web-cam.component.html',
  styleUrls: ['./web-cam.component.css']
})
export class WebCamComponent implements OnInit {

  @ViewChild('webCamDrawerTemp', { static: false }) webCamDrawerTemp?: TemplateRef<{
    $implicit: {};
    drawerRef: NzDrawerRef<any>;
  }>;

  @ViewChild('documentAddTpl', { static: false }) documentAddTpl?: TemplateRef<{
    $implicit: {};
    drawerRef: NzDrawerRef<any>;
  }>;

  @ViewChild('documentShowTpl', { static: false }) documentShowTpl?: TemplateRef<{
    $implicit: {};
    drawerRef: NzDrawerRef<any>;
  }>;

  @ViewChild('DocumentFooter', { static: false }) DocumentFooter?: TemplateRef<{}>;

  @ViewChild('DocumentHeader', { static: false }) DocumentHeader?: TemplateRef<{}>;

  @ViewChild('SendToRefillFooter', { static: false }) SendToRefillFooter?: TemplateRef<{}>;


  fileList1: NzUploadFile[] = []
  showCamera: boolean = false;
  showImage: boolean = false;
  ApplicantData: ImageData[] = [];
  private allApplicantPhotos: ImageData[] = [];
  ImageData: Documents = new Documents();
  @Input() APPLICANT_ID!: number;
  @Input() basicInfo!: BasicInfo;
  ROLE_ID!: number;

  show_remark: boolean = false;
  REMARK: string = '';

  constructor(private api: ApiService, private message: NzNotificationService, private drawerService: NzDrawerService) { }



  public ngOnInit(): void {

    this.ROLE_ID = Number(sessionStorage.getItem('ROLE_ID'));


    if (this.APPLICANT_ID) {
      this.getApplicant();
      this.api.getBasic(this.APPLICANT_ID).subscribe({
        next: (res) => {
          if (res['code'] == 200 && res['data'].length > 0) {
            this.basicInfo = res['data'][0];
            this.filterAndSyncApplicants();
          }
        }
      });
    }

    WebcamUtil.getAvailableVideoInputs()
      .then((mediaDevices: MediaDeviceInfo[]) => {
        this.multipleWebcamsAvailable = mediaDevices && mediaDevices.length > 1;
      });
  }

  isDocumentMandatory(document: Documents): boolean {
    if (!document || !document.DOCUMENT_NAME) return false;
    const name = document.DOCUMENT_NAME.trim();
    if (name === 'Applicant Photo' || name === 'Applicant Address Proof' || name === 'Applicant ID Proof') {
      return true;
    }
    if (name === 'Signature' || name === 'Sign' || name === 'Applicant Signature') {
      const appNo = Number(document.APPLICANT_NO || this.ApplicantDetails?.APPLICANT_NO || 1);
      if (this.isMinorApplicant()) {
        return appNo !== 1;
      }
      return appNo === 1;
    }
    return false;
  }

  isMinorApplicant(): boolean {
    if (!this.basicInfo) return false;
    const isMinorVal: any = (this.basicInfo as any)['IS_MINOR'];
    if (isMinorVal === true || isMinorVal === 1 || isMinorVal === '1' || isMinorVal === 'true') {
      return true;
    }
    const age1 = Number(this.basicInfo['AGE_1']);
    if (age1 > 0 && age1 < 18) {
      return true;
    }
    const rawApps = (this.basicInfo as any)['APPLICANTS_DATA'];
    if (rawApps) {
      try {
        const apps = typeof rawApps === 'string' ? JSON.parse(rawApps) : rawApps;
        if (Array.isArray(apps) && apps.length > 0) {
          const firstApp = apps[0];
          const appMinor = firstApp['IS_MINOR'];
          if (appMinor === true || appMinor === 1 || appMinor === '1' || (firstApp['AGE'] && Number(firstApp['AGE']) < 18)) {
            return true;
          }
        }
      } catch (e) { }
    }
    return false;
  }

  getApplicant() {
    this.api.getAllApplicantPhoto(this.APPLICANT_ID).subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          this.allApplicantPhotos = Array.isArray(res['data']) ? res['data'] : [];
          this.filterAndSyncApplicants();
        }
      }
    })
  }

  private filterAndSyncApplicants() {
    const maxApplicants = Number(this.basicInfo?.NO_OF_APPLICANT || 0);
    const source = this.allApplicantPhotos;
    this.ApplicantData = (maxApplicants > 0
      ? source.filter((a: any) => !a?.APPLICANT_NO || Number(a.APPLICANT_NO) <= maxApplicants)
      : [...source]
    ).sort((a: any, b: any) => Number(a?.APPLICANT_NO || 0) - Number(b?.APPLICANT_NO || 0));
    this.syncApplicantNames();
  }

  syncApplicantNames() {
    if (this.basicInfo && this.ApplicantData) {
      for (let applicant of this.ApplicantData) {
        const appNo = applicant?.APPLICANT_NO || 1;
        if (appNo === 1) {
          if (this.basicInfo.PRIMARY_APPLICANT_FIRST_NAME) applicant.FIRST_NAME = this.basicInfo.PRIMARY_APPLICANT_FIRST_NAME;
          if (this.basicInfo.PRIMARY_APPLICANT_MIDDLE_NAME) applicant.MIDDLE_NAME = this.basicInfo.PRIMARY_APPLICANT_MIDDLE_NAME;
          if (this.basicInfo.PRIMARY_APPLICANT_LAST_NAME) applicant.LAST_NAME = this.basicInfo.PRIMARY_APPLICANT_LAST_NAME;
        } else {
          if ((this.basicInfo as any)[`APPLICANT${appNo}_FIRST_NAME`]) applicant.FIRST_NAME = (this.basicInfo as any)[`APPLICANT${appNo}_FIRST_NAME`];
          if ((this.basicInfo as any)[`APPLICANT${appNo}_MIDDLE_NAME`]) applicant.MIDDLE_NAME = (this.basicInfo as any)[`APPLICANT${appNo}_MIDDLE_NAME`];
          if ((this.basicInfo as any)[`APPLICANT${appNo}_LAST_NAME`]) applicant.LAST_NAME = (this.basicInfo as any)[`APPLICANT${appNo}_LAST_NAME`];
        }
      }
    }
  }

  getApplicantName(applicant: any): string {
    const appNo = applicant?.APPLICANT_NO || 1;
    if (this.basicInfo) {
      let firstName = '';
      let middleName = '';
      let lastName = '';
      if (appNo === 1) {
        firstName = this.basicInfo.PRIMARY_APPLICANT_FIRST_NAME || '';
        middleName = this.basicInfo.PRIMARY_APPLICANT_MIDDLE_NAME || '';
        lastName = this.basicInfo.PRIMARY_APPLICANT_LAST_NAME || '';
      } else {
        firstName = (this.basicInfo as any)[`APPLICANT${appNo}_FIRST_NAME`] || '';
        middleName = (this.basicInfo as any)[`APPLICANT${appNo}_MIDDLE_NAME`] || '';
        lastName = (this.basicInfo as any)[`APPLICANT${appNo}_LAST_NAME`] || '';
      }
      const fullName = `${firstName} ${middleName} ${lastName}`.trim().replace(/\s+/g, ' ');
      if (fullName) return fullName;

      const applicantsData = (this.basicInfo as any)['APPLICANTS_DATA'];
      if (applicantsData) {
        try {
          const apps = typeof applicantsData === 'string'
            ? JSON.parse(applicantsData)
            : applicantsData;
          if (Array.isArray(apps) && apps.length >= appNo) {
            const targetApp = apps[appNo - 1];
            if (targetApp) {
              const appFullName = `${targetApp.FIRST_NAME || ''} ${targetApp.MIDDLE_NAME || ''} ${targetApp.LAST_NAME || ''}`.trim().replace(/\s+/g, ' ');
              if (appFullName) return appFullName;
            }
          }
        } catch (e) {}
      }
    }

    const fallback = `${applicant?.FIRST_NAME || ''} ${applicant?.MIDDLE_NAME || ''} ${applicant?.LAST_NAME || ''}`.trim().replace(/\s+/g, ' ');
    return fallback || `Applicant ${appNo}`;
  }

  takePicture(applicant: Documents) {
    this.ImageData = applicant;
    if (applicant.IMAGE_DATA) {
      this.showCamera = false;
      this.showImage = true;
    }

    else {
      this.showImage = false;
      this.showCamera = true;
    }
    const drawerRef = this.drawerService.create({
      nzTitle: "Webcam",
      nzContent: this.webCamDrawerTemp,
      nzWidth: window.screen.availWidth
    });

    this.drawerReferance = drawerRef;

    drawerRef.afterOpen.subscribe(() => {
      console.log('Drawer(Template) open');
    });

    drawerRef.afterClose.subscribe(() => {
      console.log('Drawer(Template) close');

    });

  }
  drawerReferance: any


  reCapture() {
    this.showCamera = true;
    this.ImageData.IMAGE_DATA = ''
    this.showImage = false;
  }

  public allowCameraSwitch = true;
  public multipleWebcamsAvailable = false;
  public deviceId!: string;
  public videoOptions: MediaTrackConstraints = {
    // width: {ideal: 1024},
    // height: {ideal: 576}
  };
  public errors: WebcamInitError[] = [];

  // latest snapshot
  public webcamImage!: WebcamImage;

  // webcam snapshot trigger
  private trigger: Subject<void> = new Subject<void>();
  // switch to next / previous / specific webcam; true/false: forward/backwards, string: deviceId
  private nextWebcam: Subject<boolean | string> = new Subject<boolean | string>();


  public triggerSnapshot(): void {
    this.trigger.next();
    this.showCamera = false;
    this.showImage = true;
  }

  public handleInitError(error: WebcamInitError): void {
    this.errors.push(error);
  }

  public showNextWebcam(directionOrDeviceId: boolean | string): void {
    // true => move forward through devices
    // false => move backwards through devices
    // string => move to device with given deviceId
    this.nextWebcam.next(directionOrDeviceId);
  }

  public handleImage(webcamImage: WebcamImage): void {
    console.info('received webcam image', webcamImage);
    this.ImageData.IMAGE_DATA = webcamImage.imageAsDataUrl;
  }

  public cameraWasSwitched(deviceId: string): void {
    console.log('active device: ' + deviceId);
    this.deviceId = deviceId;
  }

  public get triggerObservable(): Observable<void> {
    return this.trigger.asObservable();
  }

  public get nextWebcamObservable(): Observable<boolean | string> {
    return this.nextWebcam.asObservable();
  }


  save() {
    if (this.ImageData.IMAGE_DATA) {
      const sizeInBytes = this.getBase64SizeInBytes(this.ImageData.IMAGE_DATA as string);
      if (sizeInBytes > 120 * 1024) {
        const sizeInKb = (sizeInBytes / 1024).toFixed(1);
        this.message.error(`Captured image size (${sizeInKb} KB) exceeds the maximum limit of 120 KB. Please re-capture.`, '');
        return;
      }
    }

    this.ImageData.FILE_TYPE = 'image/jpeg';
    this.ImageData.IS_APPROVED_CHECKER = false;
    this.ImageData.IS_APPROVED_VERIFIER = false;
    this.api.updateDocument(this.ImageData).subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          this.message.success("Image uploaded successfully", '');
          this.ImageData = new Documents();
          this.getDocument(this.ApplicantDetails);
          this.drawerReferance.close();
        }

      }
    });
  }

  getBase64SizeInBytes(base64String: string): number {
    if (!base64String) return 0;
    const base64Data = base64String.indexOf(',') > -1 ? base64String.split(',')[1] : base64String;
    const padding = (base64Data.endsWith('==') ? 2 : (base64Data.endsWith('=') ? 1 : 0));
    return Math.floor((base64Data.length * 3) / 4) - padding;
  }

  DocumentTableData: Documents[] = []
  loadDocumentTable: boolean = false;

  drawerReferanceDoc: any;
  openDocuments(applicant: ImageData) {
    this.ApplicantDetails = applicant;

    this.getDocument(applicant);

    let footer


    if ((this.ROLE_ID == 2 && this.basicInfo.TRACK_ID == 2) || (this.ROLE_ID == 3 && this.basicInfo.TRACK_ID == 3)) {
      footer = this.SendToRefillFooter;
      this.show_remark = true;
    }


    const drawerRef = this.drawerService.create({
      nzTitle: "Documents - " + this.getApplicantName(applicant),
      nzContent: this.documentAddTpl,
      nzWidth: window.screen.availWidth,
      nzFooter: footer
    });

    this.drawerReferanceDoc = drawerRef;

    drawerRef.afterOpen.subscribe(() => {
      console.log('Drawer(Template) open');
    });

    drawerRef.afterClose.subscribe(() => {
      console.log('Drawer(Template) close');
      this.ApplicantDetails = new ImageData();

    });
  }

  refillVisisble: boolean = false;

  showRefillButton() {
    this.refillVisisble = false;
    if (this.ROLE_ID == 2 || this.ROLE_ID == 3) {
      for (let document of this.DocumentTableData) {
        if (!document.IS_APPROVED_CHECKER) {
          this.refillVisisble = true;
          break;
        }
      }
    }

    if (this.ROLE_ID == 3) {
      for (let document of this.DocumentTableData) {
        if (!document.IS_APPROVED_VERIFIER) {
          this.refillVisisble = true;
          break;
        }
      }
    }
  }

  getDocument(applicant: ImageData) {
    this.loadDocumentTable = true
    this.api.getDocument(applicant.APPLICANT_ID, applicant.APPLICANT_NO).subscribe({
      next: (res) => {
        if (res['code'] == 200 && res['data'].length > 0) {
          this.DocumentTableData = res['data'];
          this.showRefillButton();
          this.loadDocumentTable = false;
        }

        else {
          this.loadDocumentTable = false;
        }
      },
      error: () => {
        this.loadDocumentTable = false;
      }
    })
  }

  ApplicantDetails: ImageData = new ImageData();
  SingleDocument: Documents = new Documents();

  createDocMendetory = [
    { field: 'DOCUMENT_NAME', message: 'Document Name' },
    { field: 'MAKER_REMARK', message: 'Maker Remark' }
  ]

  createDocument() {

    let isOk = true;

    for (let field of this.createDocMendetory) {
      if (!this.SingleDocument[field.field as keyof Documents]) {
        this.message.error(`${field.message} is Mandatory`, '');
        isOk = false;
      }

    }

    if (isOk) {
      this.SingleDocument.APPLICANT_ID = this.ApplicantDetails.APPLICANT_ID;
      this.SingleDocument.APPLICANT_NO = this.ApplicantDetails.APPLICANT_NO;

      this.api.createDocument(this.SingleDocument).subscribe({
        next: (res) => {
          if (res['code'] == 200) {
            this.SingleDocument = new Documents();
            this.getDocument(this.ApplicantDetails);
          }
          else {
            this.message.error("Failed to create document", '');

          }

        },
        error: () => {
          this.message.error("Failed to create document", '');
        }
      })
    }

  }

  handleChange(event: any, data: Documents) {
    const file = event.target.files && event.target.files[0];
    if (!file) {
      return;
    }

    const isImage = file.type === 'image/jpeg' || file.type === 'image/jpg' || file.type === 'image/png' ||
      file.name.toLowerCase().endsWith('.jpg') || file.name.toLowerCase().endsWith('.jpeg') || file.name.toLowerCase().endsWith('.png');

    if (!isImage) {
      this.message.error("Only image files (JPG, JPEG, PNG) are allowed. PDF or other files are not accepted.", "");
      event.target.value = '';
      return;
    }

    const maxFileSize = 120 * 1024; // 120 KB limit
    if (file.size > maxFileSize) {
      const fileSizeInKb = (file.size / 1024).toFixed(1);
      this.message.error(`File size (${fileSizeInKb} KB) exceeds the maximum limit of 120 KB. Please upload a document up to 120 KB.`, '');
      event.target.value = '';
      return;
    }

    console.log("Files", file);
    data.FILE_TYPE = file.type || (file.name.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg');

    let reader = new FileReader();

    reader.onloadend = () => {
      console.log(reader.result);

      data.IMAGE_DATA = reader.result;
      data.IS_APPROVED_CHECKER = false;
      data.IS_APPROVED_VERIFIER = false;

      this.api.updateDocument(data).subscribe({
        next: (res) => {
          if (res['code'] == 200) {
            this.message.success("File uploaded Successfully", '');
          }
          else {
            this.message.error("Failed to upload File", '');
          }
        },
        error: () => {
          this.message.error("Failed to upload File", '');
        }
      });

    };
    reader.readAsDataURL(file);

  }

  FileSrc = ''
  file_type: string = '';
  current_Doc: Documents = new Documents();

  ViewDocument(data: Documents) {
    console.log(data.IMAGE_DATA);
    this.FileSrc = data.IMAGE_DATA;
    this.file_type = data.FILE_TYPE;
    this.current_Doc = data;

    let footer;
    let header;

    if (this.ROLE_ID == 1) {
      footer = this.DocumentFooter
      header = ''
    }
    else {
      footer = this.DocumentFooter;
      header = this.DocumentHeader;
    }

    const drawerRef = this.drawerService.create({
      nzTitle: "Document",
      nzContent: this.documentShowTpl,
      nzWidth: window.screen.availWidth,
      nzFooter: footer,
      nzExtra: header
    });

    this.drawerReferance = drawerRef;

    drawerRef.afterOpen.subscribe(() => {
      console.log('Drawer(Template) open');

    });

    drawerRef.afterClose.subscribe(() => {
      console.log('Drawer(Template) close');
      this.FileSrc = '';
      this.file_type = '';
      this.current_Doc = new Documents();
    });

  }

  Save() {
    this.api.updateSingleDocument(this.current_Doc).subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          this.drawerReferance.close();
          this.getDocument(this.ApplicantDetails);
        }
      }
    })
  }

  SendToRefill() {

    let isOk = true;
    if (!this.REMARK) {
      this.message.error("Remark is Mandatory field", '');
      isOk = false;
    }

    if (isOk) {
      this.basicInfo.TRACK_ID = 1;
      if (this.basicInfo.ID) {
        this.api.updateBasic(this.basicInfo).subscribe({
          next: (res) => {
            if (res.code == 200) {
              this.saveRemark()
              this.message.success("Sent to refill", '');
              this.drawerReferanceDoc.close();
            }
            else {
              this.message.error('Failed to Sent to refill', '');
            }
          },
          error: (err) => {
            this.message.error("Internal Server Error!", err);
          },
          complete: () => {
          }
        })
      }
    }


  }


  saveRemark() {
    let _REMARK_: RemarkModel = new RemarkModel();
    _REMARK_.APPLICANT_ID = this.APPLICANT_ID;
    _REMARK_.REMARK_DATE = new Date().toString();
    _REMARK_.USER_ID = Number(sessionStorage.getItem('USER_ID'));
    _REMARK_.REMARK = this.REMARK;

    this.api.getUserRole(Number(sessionStorage.getItem('ROLE_ID'))).subscribe({
      next: (res) => {
        if (res['code'] == 200 && res['data'].length > 0) {
          _REMARK_.ROLE = res['data'][0]['NAME']
          this.api.getUser({ user_id: _REMARK_.USER_ID }).subscribe({
            next: (result) => {
              if (result['code'] == 200 && result['data'].length > 0) {
                _REMARK_.USER_NAME = result['data'][0]['NAME']
                this.createRemark(_REMARK_);
              }
            }
          })

        }
      }
    })

  }

  createRemark(data: RemarkModel) {
    this.api.createRemark(data).subscribe({
      next: (res) => {
        if (res['code'] == 200) {

        }
      }
    })
  }


  zoomIn() {
    let img_ref: any = document.getElementById('img');

    let currWidth = img_ref.clientWidth;

    img_ref.style.width = (Number(currWidth) + 100) + "px";
  }

  zoomOut() {
    let img_ref: any = document.getElementById('img');
    let currWidth = img_ref.clientWidth;

    // if (currWidth == 100) return false;
    // else {
    img_ref.style.width = (currWidth - 100) + "px";
    //   return;
    // }
  }
  rotateRight() {
    let img_ref: any = document.getElementById('img');

    const transform = img_ref.style.transform;

    let rotation = 0;

    if (transform) {
      rotation = Number(transform.match(/rotate\((.*?)\)/)[1].replace('deg', ''));

      console.log(rotation);
    }

    if (rotation + 90 > 360) {
      rotation = 0;
    }

    console.log(rotation);

    img_ref.style.transform = `rotate(${rotation + 90}deg)`;
  }

  rotateLeft() {

    let img_ref: any = document.getElementById('img');

    const transform = img_ref.style.transform;

    let rotation = 0;

    if (transform) {
      rotation = Number(transform.match(/rotate\((.*?)\)/)[1].replace('deg', ''));

      console.log(rotation);
    }

    if (rotation - 90 < -360) {
      rotation = 0;
    }

    console.log(rotation);

    img_ref.style.transform = `rotate(${rotation - 90}deg)`;

  }

  removeFilters() {
    let img_ref: any = document.getElementById('img');
    img_ref.style.transform = `rotate(0deg)`;
    img_ref.style.width = img_ref.naturalWidth + 'px';
  }

  download() {
    let a = document.createElement("a");
    a.href = this.FileSrc;
    a.download = `${this.current_Doc.DOCUMENT_NAME} (${this.basicInfo.ID})`;
    document.body.appendChild(a);;
    a.click();
  }




}
