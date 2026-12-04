from rest_framework.permissions import BasePermission, SAFE_METHODS


class IsStaffMember(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and (request.user.is_superuser or request.user.is_staff_member))


class ModulePermission(BasePermission):
    """
    Enforces backend RBAC per module & HTTP method.
    Set `permission_module = "products"` (etc.) on the ViewSet / APIView.
    """
    METHOD_ACTION = {
        "GET": "view", "HEAD": "view", "OPTIONS": "view",
        "POST": "create", "PUT": "update", "PATCH": "update", "DELETE": "delete",
    }

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_superuser:
            return True
        if not user.is_staff_member:
            return False
        module = getattr(view, "permission_module", None)
        if not module:
            return True
        action = self.METHOD_ACTION.get(request.method, "view")
        return user.has_perm_code(f"{module}.{action}")


class PublicReadOrModulePermission(BasePermission):
    """Allows unauthenticated GET/HEAD/OPTIONS for storefront browsing; enforces RBAC for writes."""
    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return ModulePermission().has_permission(request, view)
