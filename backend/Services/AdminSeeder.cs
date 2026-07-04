using Microsoft.AspNetCore.Identity;
using PersonalAssistantAPI.Models;

namespace PersonalAssistantAPI.Services
{
    public interface IAdminSeeder
    {
        Task SeedAsync();
    }

    public class AdminSeeder : IAdminSeeder
    {
        private readonly RoleManager<IdentityRole> _roleManager;
        private readonly UserManager<ApplicationUser> _userManager;

        public AdminSeeder(RoleManager<IdentityRole> roleManager, UserManager<ApplicationUser> userManager)
        {
            _roleManager = roleManager;
            _userManager = userManager;
        }

        public async Task SeedAsync()
        {
            const string adminRole = "Admin";
            const string adminEmail = "admin@assistant.local";
            const string adminPassword = "Admin@12345"; // change in production

            if (!await _roleManager.RoleExistsAsync(adminRole))
            {
                await _roleManager.CreateAsync(new IdentityRole(adminRole));
            }

            var user = await _userManager.FindByEmailAsync(adminEmail);
            if (user == null)
            {
                user = new ApplicationUser
                {
                    UserName = adminEmail,
                    Email = adminEmail,
                    EmailConfirmed = true,
                    FullName = "System Administrator"
                };
                var createResult = await _userManager.CreateAsync(user, adminPassword);
                if (!createResult.Succeeded)
                {
                    var errors = string.Join(", ", createResult.Errors.Select(e => e.Description));
                    throw new Exception($"Failed to create admin user: {errors}");
                }
            }

            var roles = await _userManager.GetRolesAsync(user);
            if (!roles.Contains(adminRole))
            {
                await _userManager.AddToRoleAsync(user, adminRole);
            }
        }
    }
}


