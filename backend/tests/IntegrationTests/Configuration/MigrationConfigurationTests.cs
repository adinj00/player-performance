using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using PlayerPerformance.Api.Configuration;
using PlayerPerformance.Infrastructure.Files;
using PlayerPerformance.Infrastructure.Imports;

namespace PlayerPerformance.IntegrationTests.Configuration;

public sealed class MigrationConfigurationTests
{
    public static IEnumerable<object[]> JsonCases()
    {
        foreach (var (mode, key, valid) in new[]
        {
            ("KNOWN_NETWORKS", "KnownNetworks", "[\"192.0.2.0/24\",\"2001:db8:1::/48\"]"),
            ("KNOWN_PROXIES", "KnownProxies", "[\"192.0.2.10\",\"2001:db8:1::10\"]")
        })
        {
            yield return ["SAME_ORIGIN", mode, key, valid, true];
            foreach (var invalid in new[] { "missing", "null", "[]", "[null]" })
                yield return ["SAME_ORIGIN", mode, key, invalid, false];
        }
        foreach (var invalid in new[] { "192.0.2.0/33", "2001:db8:1::/129", "192.0.2.0/-1", "192.0.2.7/24", "2001:db8:1::7/48", "0.0.0.0/0", "::/0" })
            yield return ["SAME_ORIGIN", "KNOWN_NETWORKS", "KnownNetworks", $"[\"{invalid}\"]", false];
        yield return ["SAME_ORIGIN", "KNOWN_PROXIES", "KnownProxies", "[\"invalid-secret-fixture\"]", false];
        foreach (var (mode, inactive) in new[] { ("KNOWN_PROXIES", "KnownNetworks"), ("KNOWN_NETWORKS", "KnownProxies") })
            foreach (var value in new[] { "missing", "[]", "null", "[null]" })
                yield return ["SAME_ORIGIN", mode, inactive, value, value is "missing" or "[]"];
        foreach (var key in new[] { "TrustedProxyMode", "PublicApiOrigin", "DataProtection:ApplicationName", "DataProtection:KeysPath" })
            foreach (var value in new[] { "missing", "null" })
                yield return ["SAME_ORIGIN", "DIRECT", key, value, false];
        foreach (var topology in new[] { "SAME_ORIGIN", "SPLIT_ORIGIN" })
        {
            foreach (var value in new[] { "missing", "[]", "null", "[null]" })
                yield return [topology, "DIRECT", "AllowedFrontendOrigins", value, topology == "SAME_ORIGIN" && value is "missing" or "[]"];
            yield return [topology, "DIRECT", "AllowedFrontendOrigins", "[\"https://frontend.example.test\"]", topology == "SPLIT_ORIGIN"];
        }
    }

    [Theory]
    [MemberData(nameof(JsonCases))]
    public void JsonProvider_PreservesValidationBeforePrivatePathInitialization(string topology, string mode, string key, string value, bool valid)
    {
        var root = Directory.CreateTempSubdirectory("pp-upgrade-json-").FullName;
        try
        {
            var profile = new JsonObject
            {
                ["Deployment"] = new JsonObject
                {
                    ["Topology"] = topology,
                    ["TrustedProxyMode"] = mode,
                    ["PublicWebOrigin"] = "https://production.example.test",
                    ["PublicApiOrigin"] = "https://production.example.test",
                    ["BuildVersion"] = "fixture",
                    ["CommitSha"] = "fixture",
                    ["KnownProxies"] = new JsonArray("192.0.2.10", "2001:db8:1::10"),
                    ["KnownNetworks"] = new JsonArray("192.0.2.0/24", "2001:db8:1::/48")
                },
                ["DataProtection"] = new JsonObject { ["ApplicationName"] = "fixture", ["KeysPath"] = Path.Combine(root, "keys") },
                ["FileStorage"] = new JsonObject { ["Provider"] = "ApprovedProvider" },
                ["Imports"] = new JsonObject { ["TemporaryWorkingDirectory"] = Path.Combine(root, "imports") }
            };
            var section = (JsonObject)profile[key.StartsWith("DataProtection:") ? "DataProtection" : "Deployment"]!;
            var property = key.Split(':').Last();
            if (value == "missing")
                section.Remove(property);
            else
                section[property] = JsonNode.Parse(value);
            var builder = WebApplication.CreateBuilder(new WebApplicationOptions { EnvironmentName = "Production", ContentRootPath = root });
            builder.Configuration.Sources.Clear();
            using var json = new MemoryStream(Encoding.UTF8.GetBytes(profile.ToJsonString()));
            builder.Configuration.AddJsonStream(json);
            builder.Services.AddOptions<FileStorageOptions>().Bind(builder.Configuration.GetSection("FileStorage"));
            builder.Services.AddOptions<ImportOptions>().Bind(builder.Configuration.GetSection("Imports"));
            builder.Services.AddProductionConfiguration(builder.Configuration, builder.Environment);
            using var services = builder.Services.BuildServiceProvider();
            void Validate()
            {
                _ = services.GetRequiredService<IOptions<DeploymentOptions>>().Value;
                _ = services.GetRequiredService<IOptions<DataProtectionSettings>>().Value;
            }
            if (valid)
                Validate();
            else
            {
                var error = Assert.Throws<OptionsValidationException>(Validate);
                Assert.DoesNotContain("invalid-secret-fixture", error.Message);
                Assert.Contains(key.StartsWith("DataProtection:") ? "DataProtection" : "deployment", error.Message, StringComparison.OrdinalIgnoreCase);
            }
            Assert.False(Directory.Exists(Path.Combine(root, "keys")));
            Assert.False(Directory.Exists(Path.Combine(root, "imports")));
        }
        finally { Directory.Delete(root); }
    }

    [Theory]
    [InlineData("DIRECT", "127.0.0.1", true)]
    [InlineData("DIRECT", "::1", true)]
    [InlineData("DIRECT", "198.51.100.20", false)]
    [InlineData("KNOWN_PROXIES", "192.0.2.10", true)]
    [InlineData("KNOWN_PROXIES", "2001:db8:1::10", true)]
    [InlineData("KNOWN_NETWORKS", "192.0.2.20", true)]
    [InlineData("KNOWN_NETWORKS", "2001:db8:1::20", true)]
    [InlineData("KNOWN_PROXIES", "127.0.0.1", false)]
    [InlineData("KNOWN_NETWORKS", "::1", false)]
    [InlineData("KNOWN_PROXIES", "198.51.100.20", false)]
    [InlineData("KNOWN_PROXIES", "2001:db8:2::20", false)]
    [InlineData("KNOWN_NETWORKS", "198.51.100.20", false)]
    [InlineData("KNOWN_NETWORKS", "2001:db8:2::20", false)]
    public async Task Forwarding_OnlyTrustsSelectedPeersAndOneHop(string mode, string peer, bool trusted)
    {
        var options = ProductionServiceCollectionExtensions.CreateForwardedHeadersOptions(new DeploymentOptions
        {
            TrustedProxyMode = mode,
            KnownProxies = ["192.0.2.10", "2001:db8:1::10"],
            KnownNetworks = ["192.0.2.0/24", "2001:db8:1::/48"]
        });
        Assert.Equal(1, options.ForwardLimit);
        if (mode == "KNOWN_PROXIES")
        { Assert.Equal(2, options.KnownProxies.Count); Assert.Empty(options.KnownIPNetworks); }
        if (mode == "KNOWN_NETWORKS")
        { Assert.Empty(options.KnownProxies); Assert.Equal(2, options.KnownIPNetworks.Count); }
        var builder = WebApplication.CreateBuilder();
        builder.WebHost.UseTestServer();
        await using var app = builder.Build();
        app.Use((context, next) => { context.Connection.RemoteIpAddress = IPAddress.Parse(peer); context.Request.Scheme = "http"; return next(context); });
        app.UseForwardedHeaders(options);
        app.Run(context => context.Response.WriteAsJsonAsync(new { Remote = context.Connection.RemoteIpAddress!.ToString(), context.Request.Scheme, Host = context.Request.Host.Host }));
        await app.StartAsync();
        using var client = app.GetTestClient();
        using var request = new HttpRequestMessage(HttpMethod.Get, "http://original.example.test/");
        request.Headers.Add("X-Forwarded-For", "203.0.113.90, 198.51.100.30");
        request.Headers.Add("X-Forwarded-Proto", "http, https");
        request.Headers.Add("X-Forwarded-Host", "spoofed.example.test");
        using var response = await client.SendAsync(request);
        var observed = (await response.Content.ReadFromJsonAsync<JsonObject>())!;
        Assert.Equal(trusted ? "198.51.100.30" : peer, observed["remote"]!.GetValue<string>());
        Assert.Equal(trusted ? "https" : "http", observed["scheme"]!.GetValue<string>());
        Assert.Equal("original.example.test", observed["host"]!.GetValue<string>());
    }
}
