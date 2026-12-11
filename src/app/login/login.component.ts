import { Component, EventEmitter, HostListener, OnInit, Output } from '@angular/core';
import { Router } from '@angular/router';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { environment } from '../../environments/environment';
import { SessionUserDetails } from '../common_modules/session_storage/SessionUserDetails';
import { ApiService } from '../service/api.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
})

export class LoginComponent implements OnInit {

  @Output() logined = new EventEmitter<boolean>();
  @Output() passwordReset = new EventEmitter<boolean>();
  @Output() forgotPassword = new EventEmitter<boolean>();

  USER_NAME = '';
  PASSWORD = '';
  isMobileView = false;

  isloginSpinning: boolean = false;
  isLogedIn: boolean = false;

  passwordPolicy: any;

  passwordVisible = false;

  isForgotPasswordEnabled: boolean = false;

  constructor(private api: ApiService, private router: Router, private message: NzNotificationService) { }

  @HostListener('window:resize', ['$event'])
  onResize(event: Event): void {
    this.checkScreenSize();
  }

  ngOnInit(): void {
    this.isLogedIn = false;
    this.checkScreenSize();
    this.getPasswordPolicy();
    this.loadForgotPasswordStatus();
  }

  loadForgotPasswordStatus(): void {
    if (!environment.enableForgotPassword) {
      this.isForgotPasswordEnabled = false;
      return;
    }

    this.api.getForgotPasswordStatus().subscribe({
      next: (res) => {
        this.isForgotPasswordEnabled = Boolean(
          res && res['code'] == 200 && res['ENABLE_FORGOT_PASSWORD']
        );
      },
      error: () => {
        this.isForgotPasswordEnabled = false;
      }
    });
  }

  getPasswordPolicy() {
    this.api.getPasswordPolicyData().subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          this.passwordPolicy = res['data'];
        }
      }
    });
  }

  checkScreenSize(): void {
    this.isMobileView = window.innerWidth <= 768;
  }

  login(): void {
    if (!this.USER_NAME || !this.USER_NAME.trim()) {
      this.message.error('Please enter Username', '');
      return;
    }

    if (!this.PASSWORD || !this.PASSWORD.trim()) {
      this.message.error('Please enter Password', '');
      return;
    }

    sessionStorage.clear();
    this.isloginSpinning = true;
    this.api.login(this.USER_NAME.trim(), this.PASSWORD).subscribe({
      next: (data) => {
        this.isloginSpinning = false;
        if (data['code'] == 200 && data['data']) {
          if (this.passwordPolicy) {
            let passwordPatternStr = `^(?=(.*[A-Z]){${this.passwordPolicy.FR_CAPITAL_LETTERS},})(?=(.*[a-z]){${this.passwordPolicy.FR_SMALL_LETTERS},})(?=(.*\\d){${this.passwordPolicy.FR_NUMBERS},})(?=(.*[\\W_]){${this.passwordPolicy.FR_SYMBOLS},}).{${this.passwordPolicy.PASSWORD_LENGTH},}$`;
            let passwordPatternRegex = new RegExp(String.raw`${passwordPatternStr}`);

            if (!data['data']['PASSWORD_RESET_DATE']) {
              this.message.warning("Please reset the password to something secure", "");
              this.passwordReset.emit(true);
              return;
            }
            else if (!passwordPatternRegex.test(this.PASSWORD)) {
              this.message.warning("Password policy has been updated", "Please reset the password");
              this.passwordReset.emit(true);
              return;
            }
            else if (data['data']['DAYS_OF_RESET_PASS'] >= this.passwordPolicy.FR_PASSWORD_RESET) {
              this.message.warning("Your password has been expired", "Please reset the password");
              this.passwordReset.emit(true);
              return;
            }
          }

          SessionUserDetails.setSessionStorage(data['data']);
          this.logined.emit(true);
        }
        else if (data['code'] == 404 || data['code'] == 401) {
          this.message.error(data['message'] || 'Invalid Username or Password!', '');
        }
        else {
          this.message.error(data['message'] || 'Invalid Username or Password!', '');
        }
      },
      error: (err) => {
        this.isloginSpinning = false;
        let errMsg = 'Invalid Username or Password!';
        if (err?.error?.message) {
          errMsg = err.error.message;
        } else if (err?.status === 400 && err?.error?.message) {
          errMsg = err.error.message;
        } else if (err?.status >= 500) {
          errMsg = 'Internal server error. Please try again later.';
        }
        this.message.error(errMsg, '');
      }
    });
  }

  passwordResetFn() {
    this.passwordReset.emit(true);
  }

  forgotPasswordFn() {
    if (!this.isForgotPasswordEnabled) {
      return;
    }
    this.forgotPassword.emit(true);
  }

}
