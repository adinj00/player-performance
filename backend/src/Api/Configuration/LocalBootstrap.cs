using System.Runtime.InteropServices;
using System.Text.Json;
using Microsoft.Extensions.Options;
using PlayerPerformance.Infrastructure.Identity;

namespace PlayerPerformance.Api.Configuration;

internal sealed class LocalBootstrap : IOptions<FirstAdminBootstrapOptions>
{
    internal const string Switch = "--local-bootstrap-stdin";
    private const int MaxPayloadBytes = 4096;

    public FirstAdminBootstrapOptions Value { get; private set; } = new();

    public async Task ReadAsync()
    {
        if (!OperatingSystem.IsWindows() || !Console.IsInputRedirected || GetFileType(GetStdHandle(-10)) != 3)
            throw Rejected();

        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(15));
        using var input = Console.OpenStandardInput();
        var bytes = new byte[MaxPayloadBytes + 1];
        try
        {
            var count = await input.ReadAtLeastAsync(bytes, bytes.Length, false, timeout.Token);
            if (count == 0 || count > MaxPayloadBytes)
                throw Rejected();

            using var document = JsonDocument.Parse(bytes.AsMemory(0, count));
            var fields = new HashSet<string>(["Enabled", "Email", "Name", "TemporaryPassword"], StringComparer.Ordinal);
            if (document.RootElement.ValueKind != JsonValueKind.Object ||
                document.RootElement.EnumerateObject().Any(property => !fields.Remove(property.Name)) || fields.Count != 0)
                throw Rejected();

            var payload = document.RootElement.Deserialize<FirstAdminBootstrapOptions>();
            if (payload is null || payload.GetEmptyStoreValidationError() is not null)
                throw Rejected();
            Value = payload;
        }
        catch (Exception error) when (error is JsonException or IOException or OperationCanceledException)
        {
            throw Rejected();
        }
        finally
        {
            Array.Clear(bytes);
        }
    }

    private static InvalidOperationException Rejected() => new("The local bootstrap pipe did not provide valid input.");

    [DllImport("kernel32.dll", ExactSpelling = true)]
    private static extern IntPtr GetStdHandle(int handle);

    [DllImport("kernel32.dll", ExactSpelling = true)]
    private static extern uint GetFileType(IntPtr handle);
}
