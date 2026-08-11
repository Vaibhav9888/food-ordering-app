import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-register',
  imports: [FormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css',
})
export class RegisterComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly name = signal('');
  readonly email = signal('');
  readonly password = signal('');
  readonly errorMessage = signal('');
  readonly submitting = signal(false);

  submit(): void {
    if (!this.name().trim() || !this.email().trim() || this.password().length < 4) {
      this.errorMessage.set('Please fill in all fields (password must be at least 4 characters).');
      return;
    }

    this.submitting.set(true);
    this.authService.register(this.name(), this.email(), this.password()).subscribe((result) => {
      this.submitting.set(false);
      if (!result.success) {
        this.errorMessage.set(result.message);
        return;
      }
      this.router.navigateByUrl('/');
    });
  }
}
