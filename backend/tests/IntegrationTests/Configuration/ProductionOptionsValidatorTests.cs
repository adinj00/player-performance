using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Microsoft.Extensions.Hosting;
using PlayerPerformance.Api.Configuration;
using PlayerPerformance.Infrastructure.Files;
using PlayerPerformance.Infrastructure.Imports;

namespace PlayerPerformance.IntegrationTests.Configuration;

public sealed class ProductionOptionsValidatorTests
{
    [Fact]
    public void NativeProductionProviderBindsSyntheticExternalValues()
    {
        using var contentRoot = new TemporaryDirectory();
        var prefix = $"PP_BINDING_{Guid.NewGuid():N}_";
        var connection = "Host=synthetic.example.test;Database=fixture;Username=fixture";
        var inputs = new Dictionary<string, string>
        {
            ["ConnectionStrings__DefaultConnection"] = connection,
            ["Deployment__Topology"] = "SAME_ORIGIN",
            ["Deployment__TrustedProxyMode"] = "DIRECT",
            ["Deployment__PublicWebOrigin"] = "https://production.example.test",
            ["Deployment__PublicApiOrigin"] = "https://production.example.test",
            ["Deployment__BuildVersion"] = "binding-proof",
            ["Deployment__CommitSha"] = "fixture",
            ["FileStorage__Provider"] = "SyntheticProvider",
            ["Imports__TemporaryWorkingDirectory"] = Path.Combine(contentRoot.Path, "imports"),
            ["DataProtection__ApplicationName"] = "production-fixture",
            ["DataProtection__KeysPath"] = Path.Combine(contentRoot.Path, "keys"),
            ["RateLimits__AuthSensitivePermitLimit"] = "12"
        };

        try
        {
            foreach (var input in inputs)
                Environment.SetEnvironmentVariable(prefix + input.Key, input.Value);
            var builder = WebApplication.CreateBuilder(new WebApplicationOptions
            {
                EnvironmentName = Environments.Production,
                ContentRootPath = contentRoot.Path
            });
            builder.Configuration.Sources.Clear();
            builder.Configuration.AddEnvironmentVariables(prefix);
            builder.Services.AddOptions<FileStorageOptions>().Bind(builder.Configuration.GetSection("FileStorage"));
            builder.Services.AddOptions<ImportOptions>().Bind(builder.Configuration.GetSection("Imports"));
            builder.Services.AddProductionConfiguration(builder.Configuration, builder.Environment);

            using var services = builder.Services.BuildServiceProvider();
            Assert.Equal(connection, builder.Configuration.GetConnectionString("DefaultConnection"));
            Assert.Equal("binding-proof", services.GetRequiredService<IOptions<DeploymentOptions>>().Value.BuildVersion);
            Assert.Equal("SyntheticProvider", services.GetRequiredService<IOptions<FileStorageOptions>>().Value.Provider);
            Assert.Equal(inputs["DataProtection__KeysPath"], services.GetRequiredService<IOptions<DataProtectionSettings>>().Value.KeysPath);
            Assert.Equal(12, services.GetRequiredService<IOptions<RateLimitSettings>>().Value.AuthSensitivePermitLimit);
        }
        finally
        {
            foreach (var key in inputs.Keys)
                Environment.SetEnvironmentVariable(prefix + key, null);
        }
    }

    [Fact]
    public void Validate_ShouldAcceptValidSplitOriginProfile()
    {
        var result = CreateValidator().Validate(null, ValidOptions("SPLIT_ORIGIN", ["https://app.example.ba"]));
        Assert.True(result.Succeeded);
    }

    [Theory]
    [InlineData("http://performance.example.ba")]
    [InlineData("https://localhost")]
    [InlineData("https://*.example.ba")]
    public void Validate_ShouldRejectUnsafePublicOrigin(string origin)
    {
        var result = CreateValidator().Validate(null, ValidOptions(publicWebOrigin: origin));
        Assert.False(result.Succeeded);
        Assert.DoesNotContain(origin, string.Join(' ', result.Failures!));
    }

    [Fact]
    public void Validate_ShouldRejectSplitOriginWithoutAllowedOrigin()
    {
        var result = CreateValidator().Validate(null, ValidOptions("SPLIT_ORIGIN", []));
        Assert.False(result.Succeeded);
    }

    [Fact]
    public void DataProtectionValidator_ShouldRejectMissingPersistentSettings()
    {
        var validator = new DataProtectionSettingsValidator(new ProductionEnvironment(), Options.Create(new ImportOptions()));
        var result = validator.Validate(null, new DataProtectionSettings());
        Assert.False(result.Succeeded);
    }

    [Fact]
    public void ProductionValidatorsRejectLocalStorageUnsafeKeysAndInvalidProxy()
    {
        var environment = new ProductionEnvironment();
        var storage = new FileStorageOptionsValidator(environment).Validate(null, new FileStorageOptions { Provider = "Local" });
        Assert.Contains("Development", Assert.Single(storage.Failures!));

        var keys = new DataProtectionSettingsValidator(environment, Options.Create(new ImportOptions()))
            .Validate(null, new DataProtectionSettings { ApplicationName = "fixture", KeysPath = Path.Combine(Path.GetTempPath(), "wwwroot", "keys") });
        Assert.Equal("DataProtection keys path is unsafe.", Assert.Single(keys.Failures!));

        var proxy = CreateValidator().Validate(null, new DeploymentOptions
        {
            Topology = "SAME_ORIGIN",
            PublicWebOrigin = "https://production.example.test",
            PublicApiOrigin = "https://production.example.test",
            TrustedProxyMode = "KNOWN_PROXIES",
            KnownProxies = ["malformed-proxy-fixture"]
        });
        Assert.Equal("Deployment:KnownProxies contains an invalid IP address.", Assert.Single(proxy.Failures!));
    }

    [Theory]
    [InlineData(0, 20, 4, 60)]
    [InlineData(10, 0, 4, 60)]
    [InlineData(10, 20, 0, 60)]
    public void RateLimits_ShouldRejectNonPositiveValues(int auth, int token, int upload, int seconds)
    {
        var result = new RateLimitSettingsValidator().Validate(null, new RateLimitSettings
        {
            AuthSensitivePermitLimit = auth,
            TokenSetupPermitLimit = token,
            UploadCreatePermitLimit = upload,
            WindowSeconds = seconds
        });
        Assert.False(result.Succeeded);
    }

    private static ProductionOptionsValidator CreateValidator() => new(new ProductionEnvironment(), Options.Create(new FileStorageOptions
    {
        Provider = "ApprovedProvider",
        MaxObjectSizeBytes = 1,
        ResolvedLocalRootPath = Path.Combine(Path.GetTempPath(), "storage")
    }), Options.Create(new ImportOptions
    {
        TemporaryWorkingDirectory = Path.Combine(Path.GetTempPath(), "imports")
    }));
    private static DeploymentOptions ValidOptions(string topology = "SAME_ORIGIN", string[]? allowedOrigins = null, string publicWebOrigin = "https://performance.example.ba") => new()
    {
        Topology = topology,
        PublicWebOrigin = publicWebOrigin,
        PublicApiOrigin = "https://performance.example.ba",
        AllowedFrontendOrigins = allowedOrigins ?? [],
        TrustedProxyMode = "DIRECT",
        BuildVersion = "test",
        CommitSha = "abc"
    };

    private sealed class ProductionEnvironment : IHostEnvironment
    {
        public string EnvironmentName { get; set; } = Environments.Production;
        public string ApplicationName { get; set; } = "tests";
        public string ContentRootPath { get; set; } = AppContext.BaseDirectory;
        public Microsoft.Extensions.FileProviders.IFileProvider ContentRootFileProvider { get; set; } = new Microsoft.Extensions.FileProviders.NullFileProvider();
    }

    private sealed class TemporaryDirectory : IDisposable
    {
        public string Path { get; } = Directory.CreateTempSubdirectory("pp-production-binding-").FullName;
        public void Dispose() => Directory.Delete(Path);
    }
}
