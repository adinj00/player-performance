namespace PlayerPerformance.Application.Auth;

public sealed record NewStaffSession(Guid Id, Guid UserId, Guid[] BrowserIds, DateTimeOffset CreatedUtc, DateTimeOffset ExpiresUtc);

public interface IStaffSessionStore
{
    Task<bool> CreateAsync(NewStaffSession session, CancellationToken cancellationToken);

    Task<bool> IsLiveAsync(Guid id, Guid userId, CancellationToken cancellationToken);

    Task<bool> RenewAsync(Guid id, Guid userId, TimeSpan lifetime, CancellationToken cancellationToken);

    Task EndAsync(Guid id, CancellationToken cancellationToken);

    Task CleanUpAsync(Guid userId, CancellationToken cancellationToken);
}

public sealed class StaffSignInSupersededException : Exception;
