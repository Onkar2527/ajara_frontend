import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { SessionUserDetails } from './common_modules/session_storage/SessionUserDetails';
import { ApiService } from './service/api.service';

@Injectable({
  providedIn: 'root'
})
export class AdminGuard implements CanActivate {
  constructor(private router: Router, private api: ApiService) { }

  canActivate(): Observable<boolean> | boolean {
    if (!SessionUserDetails.checkSessionStorage()) {
      this.router.navigate(['/login']);
      return false;
    }

    const roleId = Number(sessionStorage.getItem('ROLE_ID'));
    if (roleId === 4) {
      return true;
    }

    const cachedRoleName = (sessionStorage.getItem('ROLE_NAME') || '').toLowerCase();
    if (cachedRoleName) {
      if (cachedRoleName.includes('admin')) {
        return true;
      }
      this.router.navigate(['/dashboard']);
      return false;
    }

    if (!roleId) {
      this.router.navigate(['/dashboard']);
      return false;
    }

    return this.api.getUserRole(roleId).pipe(
      map((res: any) => {
        const roleName = String(res?.data?.[0]?.NAME || '').toLowerCase();
        if (roleName) {
          sessionStorage.setItem('ROLE_NAME', res.data[0].NAME);
        }
        if (roleName.includes('admin')) {
          return true;
        }
        this.router.navigate(['/dashboard']);
        return false;
      }),
      catchError(() => {
        this.router.navigate(['/dashboard']);
        return of(false);
      })
    );
  }
}
