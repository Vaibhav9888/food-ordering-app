import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly email = signal('');
  readonly password = signal('');
  readonly errorMessage = signal('');
  readonly submitting = signal(false);

  submit(): void {
    this.submitting.set(true);
    this.authService.login(this.email(), this.password()).subscribe((result) => {
      this.submitting.set(false);
      if (!result.success) {
        this.errorMessage.set(result.message);
        return;
      }

      const redirectTo = this.route.snapshot.queryParamMap.get('redirect');
      if (this.authService.isAdmin()) {
        this.router.navigateByUrl('/admin');
      } else {
        this.router.navigateByUrl(redirectTo || '/');
      }
    });
  }
}
