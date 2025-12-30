<script lang="ts">
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import { signIn } from '@auth/sveltekit/client';
	
	let email = $state('');
	let password = $state('');
	let isLoading = $state(false);
	let error = $state<string | null>(null);
	let showPassword = $state(false);
	
	const justRegistered = $derived($page.url.searchParams.get('registered') === 'true');
	
	async function handleLogin(e: Event) {
		e.preventDefault();
		error = null;
		isLoading = true;
		
		try {
			const result = await signIn('credentials', {
				email,
				password,
				redirect: false
			});
			
			if (result?.error) {
				error = 'Invalid email or password';
			} else {
				goto('/');
			}
		} catch (err) {
			error = 'An error occurred. Please try again.';
		} finally {
			isLoading = false;
		}
	}
</script>

<svelte:head>
	<title>Sign In - Trackr</title>
</svelte:head>

<div class="auth-page animate-fade-in">
	<div class="auth-card">
		<div class="auth-header">
			<h1>Welcome Back</h1>
			<p>Sign in to continue your journey</p>
		</div>
		
		{#if justRegistered}
			<div class="success-message">
				<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<path d="M20 6L9 17l-5-5"/>
				</svg>
				Account created! Please sign in.
			</div>
		{/if}
		
		{#if error}
			<div class="error-message">
				<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<circle cx="12" cy="12" r="10"/>
					<path d="M12 8v4M12 16h.01"/>
				</svg>
				{error}
			</div>
		{/if}
		
		<form onsubmit={handleLogin}>
			<div class="form-group">
				<label for="email">Email</label>
				<input
					type="email"
					id="email"
					bind:value={email}
					placeholder="you@example.com"
					required
					autocomplete="email"
				/>
			</div>
			
			<div class="form-group">
				<label for="password">Password</label>
				<div class="password-input">
					<input
						type={showPassword ? 'text' : 'password'}
						id="password"
						bind:value={password}
						placeholder="Your password"
						required
						autocomplete="current-password"
					/>
					<button 
						type="button" 
						class="toggle-password"
						onclick={() => showPassword = !showPassword}
						aria-label={showPassword ? 'Hide password' : 'Show password'}
					>
						{#if showPassword}
							<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
								<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
								<line x1="1" y1="1" x2="23" y2="23"/>
							</svg>
						{:else}
							<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
								<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
								<circle cx="12" cy="12" r="3"/>
							</svg>
						{/if}
					</button>
				</div>
			</div>
			
			<button type="submit" class="btn btn-primary btn-full" disabled={isLoading}>
				{#if isLoading}
					<span class="spinner"></span>
					Signing in...
				{:else}
					Sign In
				{/if}
			</button>
		</form>
		
		<div class="divider">
			<span>or</span>
		</div>
		
		<button class="btn btn-oauth" onclick={() => signIn('google')}>
			<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
				<path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
				<path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
				<path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
				<path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
			</svg>
			Continue with Google
		</button>
		
		<p class="auth-footer">
			Don't have an account? <a href="/signup">Sign up</a>
		</p>
	</div>
</div>

<style>
	.auth-page {
		min-height: 70vh;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: var(--space-xl);
	}
	
	.auth-card {
		width: 100%;
		max-width: 420px;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border-subtle);
		border-radius: var(--radius-xl);
		padding: var(--space-2xl);
	}
	
	.auth-header {
		text-align: center;
		margin-bottom: var(--space-xl);
	}
	
	.auth-header h1 {
		font-size: 1.8rem;
		margin-bottom: var(--space-sm);
	}
	
	.auth-header p {
		color: var(--color-text-muted);
	}
	
	.success-message {
		display: flex;
		align-items: center;
		gap: var(--space-sm);
		padding: var(--space-md);
		background: rgba(80, 192, 128, 0.1);
		border: 1px solid var(--color-success);
		border-radius: var(--radius-md);
		color: var(--color-success);
		margin-bottom: var(--space-lg);
		font-size: 0.9rem;
	}
	
	.error-message {
		display: flex;
		align-items: center;
		gap: var(--space-sm);
		padding: var(--space-md);
		background: rgba(224, 80, 80, 0.1);
		border: 1px solid var(--color-error);
		border-radius: var(--radius-md);
		color: var(--color-error);
		margin-bottom: var(--space-lg);
		font-size: 0.9rem;
	}
	
	.form-group {
		margin-bottom: var(--space-lg);
	}
	
	.form-group label {
		display: block;
		margin-bottom: var(--space-sm);
		font-size: 0.9rem;
		color: var(--color-text);
	}
	
	.form-group input {
		width: 100%;
		padding: var(--space-md);
		background: var(--color-surface);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		color: var(--color-text);
		font-size: 1rem;
		transition: all 0.2s ease;
	}
	
	.form-group input:focus {
		outline: none;
		border-color: var(--color-primary);
		box-shadow: 0 0 0 3px var(--color-primary-subtle);
	}
	
	.form-group input::placeholder {
		color: var(--color-text-subtle);
	}
	
	.password-input {
		position: relative;
	}
	
	.toggle-password {
		position: absolute;
		right: var(--space-md);
		top: 50%;
		transform: translateY(-50%);
		color: var(--color-text-muted);
		padding: var(--space-xs);
		display: flex;
		align-items: center;
		justify-content: center;
	}
	
	.toggle-password:hover {
		color: var(--color-text);
	}
	
	.btn-full {
		width: 100%;
		padding: var(--space-md);
		font-size: 1rem;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--space-sm);
	}
	
	.btn-full:disabled {
		opacity: 0.7;
		cursor: not-allowed;
	}
	
	.spinner {
		width: 18px;
		height: 18px;
		border: 2px solid transparent;
		border-top-color: currentColor;
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}
	
	@keyframes spin {
		to { transform: rotate(360deg); }
	}
	
	.divider {
		display: flex;
		align-items: center;
		gap: var(--space-md);
		margin: var(--space-xl) 0;
		color: var(--color-text-subtle);
		font-size: 0.85rem;
	}
	
	.divider::before,
	.divider::after {
		content: '';
		flex: 1;
		height: 1px;
		background: var(--color-border-subtle);
	}
	
	.btn-oauth {
		width: 100%;
		padding: var(--space-md);
		background: var(--color-surface);
		border: 1px solid var(--color-border);
		color: var(--color-text);
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--space-sm);
		border-radius: var(--radius-md);
		font-size: 0.95rem;
		transition: all 0.2s ease;
	}
	
	.btn-oauth:hover {
		background: var(--color-bg-hover);
		border-color: var(--color-border);
	}
	
	.auth-footer {
		text-align: center;
		margin-top: var(--space-xl);
		color: var(--color-text-muted);
		font-size: 0.9rem;
	}
	
	.auth-footer a {
		color: var(--color-primary);
		font-weight: 500;
	}
	
	.auth-footer a:hover {
		text-decoration: underline;
	}
</style>

